// One pipeline run: fetch feeds → prefilter → triage → merge → summarize → save → render.
// Usage: tsx src/update.ts [--data=data] [--out=_site] [--no-llm] [--render-only] [--max-summaries=10]
import { appendFileSync, readFileSync } from "node:fs";
import { z } from "zod";
import { fetchAll, type FeedItem, type FeedSource } from "./feeds.js";
import { createClient, type Usage } from "./llm/fireworks.js";
import { firstPlace, isSensitive, mentionsBarahona } from "./relevance.js";
import { renderSite } from "./render.js";
import {
  DataError,
  loadData,
  pruneState,
  saveData,
  sdDate,
  slugify,
  storyIdFor,
  type Category,
  type State,
  type Story,
} from "./store.js";
import { summarize } from "./summarize.js";
import { triage, type Decision } from "./triage.js";

const SOFT_LIMIT_MS = 9 * 60_000; // start no new LLM call after this
const HARD_LIMIT_MS = 11 * 60_000; // abort open calls
const WINDOW_MS = 72 * 3600_000;
const RECENT_MS = 48 * 3600_000;
const SUMMARIZE_MAX_AGE_MS = 7 * 86400_000;
const DAILY_CAP_USD = Number(process.env.DAILY_CAP_USD ?? "1");
const CONCURRENCY = 3;
export const SITE_URL = "https://josephb524.github.io/barahona-al-dia/";

const SourcesSchema = z.array(
  z.object({ id: z.string(), name: z.string(), homepage: z.string().url(), url: z.string().url(), mode: z.enum(["tag", "filter", "local"]) }),
);

type Args = { dataDir: string; outDir: string; noLlm: boolean; renderOnly: boolean; maxSummaries: number };

function parseArgs(argv: string[]): Args {
  const get = (name: string) => argv.find((a) => a.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
  return {
    dataDir: get("data") ?? "data",
    outDir: get("out") ?? "_site",
    noLlm: argv.includes("--no-llm"),
    renderOnly: argv.includes("--render-only"),
    maxSummaries: Number(get("max-summaries") ?? "10"),
  };
}

function setOutput(key: string, value: string): void {
  const file = process.env.GITHUB_OUTPUT;
  if (file) appendFileSync(file, `${key}=${value}\n`);
}

const CRIME = /(?<![\p{L}])(?:arrest|apres|detien|detenid|muert|muere|asesin|homicid|herid|disparo|bala|accidente|choque|incendio|robo|atraco|droga|decomis|ocupan|operativo policial|policía)/iu;

/** Category used only when triage is unavailable (tag-feed items shown as headline-only). */
function guessCategory(item: FeedItem): Category {
  return CRIME.test(`${item.title} ${item.text.slice(0, 400)}`) ? "Sucesos" : "Comunidad";
}

async function runPool<T>(items: T[], limit: number, fn: (item: T) => Promise<void>): Promise<void> {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++]!;
      await fn(item);
    }
  });
  await Promise.all(workers);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const startedAt = Date.now();
  const now = new Date();
  const nowIso = now.toISOString();
  const hard = AbortSignal.timeout(HARD_LIMIT_MS);

  let data;
  try {
    data = loadData(args.dataDir);
  } catch (err) {
    if (err instanceof DataError) {
      // Never overwrite the archive with nothing: stop before saving or deploying.
      console.error(`DATA ERROR: ${err.message}`);
      setOutput("health", "data_error");
      process.exit(1);
    }
    throw err;
  }
  const { stories, state, overrides } = data;

  if (args.renderOnly) {
    renderSite({ stories, overrides, outDir: args.outDir, now, siteUrl: SITE_URL });
    console.log(`rendered ${stories.length} stories → ${args.outDir}`);
    return;
  }

  const sources = SourcesSchema.parse(JSON.parse(readFileSync("sources.json", "utf8"))) as FeedSource[];
  const results = await fetchAll(sources);
  for (const r of results) console.log(`${r.ok ? "feed ok  " : "feed FAIL"} ${r.source.id.padEnd(22)} ${r.items.length} items ${r.error ?? ""}`);
  const feedsOk = results.filter((r) => r.ok).length;

  // Unique items; earlier sources in sources.json (tag feeds) win.
  const itemByUrl = new Map<string, FeedItem>();
  for (const r of results) for (const it of r.items) if (!itemByUrl.has(it.url)) itemByUrl.set(it.url, it);

  const blocked = new Set(overrides.block);
  const storyByUrl = new Map<string, Story>();
  for (const s of stories) for (const src of s.sources) storyByUrl.set(src.url, s);
  const storyById = new Map(stories.map((s) => [s.id, s]));

  const candidates = [...itemByUrl.values()].filter((it) => {
    const t = Date.parse(it.publishedAt);
    return t >= now.getTime() - WINDOW_MS && t <= now.getTime() + 3600_000 && !state.seen[it.url] && !blocked.has(it.url) && !storyByUrl.has(it.url);
  });
  const toTriage: FeedItem[] = [];
  for (const c of candidates) {
    if (c.mode === "filter" && !mentionsBarahona(`${c.title}\n${c.text}`)) {
      state.seen[c.url] = nowIso;
      continue;
    }
    toTriage.push(c);
  }

  // LLM setup and spend tracking
  const apiKey = args.noLlm ? undefined : process.env.FIREWORKS_API_KEY;
  const llmEnabled = !!apiKey?.trim();
  const client = createClient(apiKey, { model: process.env.FIREWORKS_MODEL });
  const today = sdDate(now);
  let llmCalls = 0;
  let llmFailures = 0;
  const addUsage = (u: Usage | undefined) => {
    if (!u) return;
    state.spend[today] = Math.round(((state.spend[today] ?? 0) + u.costUsd) * 1e6) / 1e6;
  };
  const underCap = () => (state.spend[today] ?? 0) < DAILY_CAP_USD;

  // Triage
  let decisions = new Map<string, Decision>();
  let triageOk = false;
  if (toTriage.length && llmEnabled && underCap()) {
    const recent = stories
      .filter((s) => now.getTime() - Date.parse(s.publishedAt) <= RECENT_MS)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 60);
    llmCalls++;
    try {
      const r = await triage(client, toTriage, recent, hard);
      r.usage.forEach(addUsage);
      decisions = r.decisions;
      triageOk = true;
    } catch (err) {
      llmFailures++;
      addUsage((err as { usage?: Usage }).usage);
      console.error(`triage failed: ${(err as Error).message}`);
    }
  }

  // Apply decisions
  const counts = { new: 0, merged: 0, irrelevant: 0, untriaged: 0, summarized: 0, guardFailed: 0, errors: 0 };
  const toSource = (c: FeedItem, sensitive: boolean) => ({
    outlet: c.outlet,
    title: sensitive ? "" : c.title,
    url: c.url,
    publishedAt: c.publishedAt,
    feedId: c.feedId,
    mode: c.mode,
  });
  const createStory = (c: FeedItem, category: Category) => {
    const text = `${c.title}\n${c.text}`;
    const sensitive = isSensitive(text);
    const story: Story = {
      id: storyIdFor(c.url, c.publishedAt),
      createdAt: nowIso,
      publishedAt: c.publishedAt,
      updatedAt: nowIso,
      category,
      status: "pending",
      attempts: 0,
      sensitive,
      place: firstPlace(text),
      sources: [toSource(c, sensitive)],
      ...(c.image ? { image: { url: c.image, outlet: c.outlet, articleUrl: c.url } } : {}),
      needsResummary: false,
      lastViolations: [],
    };
    stories.push(story);
    storyById.set(story.id, story);
    storyByUrl.set(c.url, story);
    counts.new++;
  };
  const addSource = (s: Story, c: FeedItem) => {
    if (s.sources.some((x) => x.url === c.url)) return;
    const newOutlet = !s.sources.some((x) => x.outlet === c.outlet);
    if (isSensitive(`${c.title}\n${c.text}`) && !s.sensitive) {
      s.sensitive = true;
      for (const x of s.sources) x.title = "";
    }
    s.sources.push(toSource(c, s.sensitive));
    if (!s.image && c.image) s.image = { url: c.image, outlet: c.outlet, articleUrl: c.url };
    if (c.publishedAt < s.publishedAt) s.publishedAt = c.publishedAt;
    s.updatedAt = nowIso;
    if (s.status === "summarized" && newOutlet) s.needsResummary = true;
    if (s.status === "gave_up") {
      s.status = "pending";
      s.attempts = 2; // one more chance with the new outlet's text
    }
    storyByUrl.set(c.url, s);
    counts.merged++;
  };

  for (const c of toTriage) {
    const d = decisions.get(c.url);
    if (!d) {
      // Without triage only tag feeds (already about Barahona) are trusted.
      if (!triageOk && c.mode === "tag") {
        createStory(c, guessCategory(c));
        state.seen[c.url] = nowIso;
      } else counts.untriaged++;
      continue; // filter/local items stay unseen and are retried next run
    }
    state.seen[c.url] = nowIso;
    if (!d.relevant) {
      counts.irrelevant++;
      continue;
    }
    if (d.sameAs?.kind === "story") {
      const s = storyById.get(d.sameAs.id);
      if (s) {
        addSource(s, c);
        continue;
      }
    } else if (d.sameAs?.kind === "candidate") {
      const s = storyByUrl.get(d.sameAs.url);
      if (s) {
        addSource(s, c);
        continue;
      }
    }
    createStory(c, d.category);
  }

  // Photos for recent stories that have none yet (e.g. stored before photos were added)
  for (const s of stories) {
    if (s.image || now.getTime() - Date.parse(s.publishedAt) > SUMMARIZE_MAX_AGE_MS) continue;
    const withImage = s.sources.map((src) => itemByUrl.get(src.url)).find((it) => it?.image);
    if (withImage?.image) s.image = { url: withImage.image, outlet: withImage.outlet, articleUrl: withImage.url };
  }

  // Summaries
  const removed = new Set(overrides.remove.map((r) => r.id));
  const queue = stories
    .filter((s) => !removed.has(s.id))
    .filter((s) => (s.status === "pending" && s.attempts < 3) || (s.status === "summarized" && s.needsResummary))
    .filter((s) => now.getTime() - Date.parse(s.publishedAt) <= SUMMARIZE_MAX_AGE_MS)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, args.maxSummaries);
  const usedSlugs = new Set(stories.map((s) => s.slug).filter(Boolean) as string[]);

  if (llmEnabled) {
    await runPool(queue, CONCURRENCY, async (s) => {
      if (Date.now() - startedAt > SOFT_LIMIT_MS || hard.aborted || !underCap()) return;
      const docs = s.sources.map((src) => {
        const it = itemByUrl.get(src.url);
        return { outlet: src.outlet, title: it?.title ?? src.title, text: it?.text ?? "" };
      });
      const textChars = docs.reduce((n, d) => n + d.text.length, 0);
      if (textChars < 150 && !s.needsResummary) {
        // The article text is no longer in the feeds (or too short): don't summarize a title.
        s.attempts++;
        if (s.attempts >= 3) s.status = "gave_up";
        return;
      }
      if (!s.sensitive && docs.some((d) => isSensitive(`${d.title}\n${d.text}`))) {
        s.sensitive = true;
        for (const x of s.sources) x.title = "";
      }
      const previous = s.status === "summarized" && s.headline && s.summary ? { headline: s.headline, summary: s.summary } : undefined;
      llmCalls++;
      try {
        const r = await summarize(client, { category: s.category, sensitive: s.sensitive, sources: docs, previous }, hard);
        r.usage.forEach(addUsage);
        if (r.ok) {
          s.headline = r.headline;
          s.summary = r.summary;
          s.status = "summarized";
          s.lastViolations = [];
          if (!s.slug) {
            let slug = `${sdDate(s.publishedAt)}-${slugify(r.headline)}`;
            for (let n = 2; usedSlugs.has(slug); n++) slug = `${sdDate(s.publishedAt)}-${slugify(r.headline)}-${n}`;
            usedSlugs.add(slug);
            s.slug = slug;
          }
          counts.summarized++;
        } else if (!previous) {
          s.status = "guard_failed";
          s.lastViolations = r.violations.map((v) => v.kind);
          counts.guardFailed++;
          console.log(`guard failed for ${s.id}: ${r.violations.map((v) => v.kind).join(", ")}`);
        }
        s.needsResummary = false; // a failed re-summary keeps the previous checked text
      } catch (err) {
        llmFailures++;
        counts.errors++;
        addUsage((err as { usage?: Usage }).usage);
        console.error(`summary failed for ${s.id}: ${(err as Error).message}`);
        if (previous) s.needsResummary = false;
        else {
          s.attempts++;
          if (s.attempts >= 3) s.status = "gave_up";
        }
      }
      s.updatedAt = nowIso;
      saveData(args.dataDir, stories, state); // keep progress if the job is killed
    });
  }

  // Health signal for the workflow's alerting
  const keyExpected = process.env.CI === "true";
  const status: State["health"]["status"] =
    feedsOk === 0 ? "feeds_down" : (keyExpected && !llmEnabled) || (llmCalls > 0 && llmFailures === llmCalls) ? "llm_down" : "ok";
  const prev = state.health;
  const recovered = status === "ok" && prev.streak >= 3;
  const streak = status === "ok" ? 0 : prev.streak + 1;
  const alert = streak >= 3 && (!prev.lastAlertAt || now.getTime() - Date.parse(prev.lastAlertAt) >= 6 * 3600_000);
  state.health = { status, streak, lastAlertAt: alert ? nowIso : status === "ok" ? null : prev.lastAlertAt };
  setOutput("health", status);
  setOutput("alert", String(alert));
  setOutput("recovered", String(recovered));

  pruneState(state, now);
  saveData(args.dataDir, stories, state);
  renderSite({ stories, overrides, outDir: args.outDir, now, siteUrl: SITE_URL });

  console.log(
    `feeds ${feedsOk}/${results.length} · candidates ${candidates.length} · triaged ${toTriage.length} · new ${counts.new} · merged ${counts.merged} · ` +
      `irrelevant ${counts.irrelevant} · waiting ${counts.untriaged} · summarized ${counts.summarized} · guard_failed ${counts.guardFailed} · ` +
      `errors ${counts.errors} · spend today $${(state.spend[today] ?? 0).toFixed(4)} · health ${status} · ${Math.round((Date.now() - startedAt) / 1000)}s`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
