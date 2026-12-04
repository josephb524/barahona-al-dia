// Stories, run state and human overrides, stored as JSON in data/.
//  - data/stories-YYYY-MM.json  written only by the pipeline (bot)
//  - data/state.json            written only by the pipeline (bot)
//  - data/overrides.json        written only by people (remove / correct / block)
// Only titles, links, outlets, dates and our own text are stored: never article text.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

export const CATEGORIES = [
  "Sucesos",
  "Política",
  "Gobierno y obras",
  "Economía",
  "Deportes",
  "Educación",
  "Salud",
  "Cultura",
  "Comunidad",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const TIME_ZONE = "America/Santo_Domingo";

const iso = z.string().refine((s) => Number.isFinite(Date.parse(s)), "not an ISO date");

export const StorySourceSchema = z.object({
  outlet: z.string(),
  /** The outlet's own headline. Empty for sensitive stories: it may name a minor or a victim. */
  title: z.string(),
  url: z.string().url(),
  publishedAt: iso,
  feedId: z.string(),
  mode: z.enum(["tag", "filter", "local"]),
});
export type StorySource = z.infer<typeof StorySourceSchema>;

export const StorySchema = z.object({
  id: z.string(),
  /** Page path segment, assigned once when the story is first summarized; never changed. */
  slug: z.string().optional(),
  createdAt: iso,
  publishedAt: iso,
  updatedAt: iso,
  category: z.enum(CATEGORIES),
  status: z.enum(["summarized", "pending", "guard_failed", "gave_up"]),
  attempts: z.number().int().min(0),
  sensitive: z.boolean(),
  place: z.string(),
  headline: z.string().optional(),
  summary: z.string().optional(),
  sources: z.array(StorySourceSchema).min(1),
  /** The outlet's photo, linked from the outlet's server (never copied); credited when shown. */
  image: z.object({ url: z.string().url(), outlet: z.string(), articleUrl: z.string().url() }).optional(),
  needsResummary: z.boolean().default(false),
  /** Kinds of the last guard violations (no text), for debugging. */
  lastViolations: z.array(z.string()).default([]),
});
export type Story = z.infer<typeof StorySchema>;

export const StateSchema = z.object({
  version: z.literal(1),
  /** URL → ISO date when the pipeline decided about it (pruned after 30 days). */
  seen: z.record(z.string(), iso),
  /** Santo Domingo date → USD spent on Fireworks that day. */
  spend: z.record(z.string(), z.number()),
  health: z.object({
    status: z.enum(["ok", "feeds_down", "llm_down"]),
    streak: z.number().int().min(0),
    lastAlertAt: iso.nullable(),
  }),
});
export type State = z.infer<typeof StateSchema>;

export const OverridesSchema = z.object({
  remove: z.array(z.object({ id: z.string(), reason: z.string().optional() })).default([]),
  correct: z.array(z.object({ id: z.string(), headline: z.string().optional(), summary: z.string().optional() })).default([]),
  block: z.array(z.string()).default([]),
  /** Outlets whose photos must not be shown (e.g. after a request from the outlet). */
  noImageOutlets: z.array(z.string()).default([]),
});
export type Overrides = z.infer<typeof OverridesSchema>;

export function emptyState(): State {
  return { version: 1, seen: {}, spend: {}, health: { status: "ok", streak: 0, lastAlertAt: null } };
}

// ---------------------------------------------------------------- dates and ids

const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" in Santo Domingo time. */
export function sdDate(isoDate: string | number | Date): string {
  return dayFmt.format(new Date(isoDate));
}

export function sdMonth(isoDate: string): string {
  return sdDate(isoDate).slice(0, 7);
}

export function storyIdFor(url: string, publishedAt: string): string {
  return `${sdDate(publishedAt)}-${createHash("sha1").update(url).digest("hex").slice(0, 8)}`;
}

export function slugify(text: string, max = 70): string {
  const base = text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (base.length <= max) return base;
  const cut = base.slice(0, max);
  return cut.slice(0, cut.lastIndexOf("-") > 20 ? cut.lastIndexOf("-") : max);
}

// ---------------------------------------------------------------- load / save

export class DataError extends Error {}

function readJson<T>(path: string, schema: z.ZodType<T>, fallback: () => T): T {
  if (!existsSync(path)) return fallback();
  const raw = readFileSync(path, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new DataError(`${path} is not valid JSON: ${(err as Error).message}`);
  }
  const res = schema.safeParse(parsed);
  if (!res.success) throw new DataError(`${path} failed validation: ${res.error.message.slice(0, 400)}`);
  return res.data;
}

export type Data = { stories: Story[]; state: State; overrides: Overrides };

/** Loads everything; throws DataError (and nothing is written) if any file is invalid. */
export function loadData(dir: string): Data {
  const stories: Story[] = [];
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter((f) => /^stories-\d{4}-\d{2}\.json$/.test(f)).sort()) {
      stories.push(...readJson(join(dir, f), z.array(StorySchema), () => []));
    }
  }
  const ids = new Set<string>();
  for (const s of stories) {
    if (ids.has(s.id)) throw new DataError(`duplicate story id ${s.id}`);
    ids.add(s.id);
  }
  return {
    stories,
    state: readJson(join(dir, "state.json"), StateSchema, emptyState),
    overrides: readJson(join(dir, "overrides.json"), OverridesSchema, () => ({ remove: [], correct: [], block: [], noImageOutlets: [] })),
  };
}

function writeIfChanged(path: string, value: unknown): boolean {
  const next = JSON.stringify(value, null, 2) + "\n";
  if (existsSync(path) && readFileSync(path, "utf8") === next) return false;
  writeFileSync(path, next);
  return true;
}

/** Writes stories (one file per month) and state. Never touches overrides.json. */
export function saveData(dir: string, stories: Story[], state: State): void {
  mkdirSync(dir, { recursive: true });
  const byMonth = new Map<string, Story[]>();
  for (const s of stories) {
    const m = sdMonth(s.publishedAt);
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m)!.push(s);
  }
  for (const [month, list] of byMonth) {
    list.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
    writeIfChanged(join(dir, `stories-${month}.json`), list);
  }
  writeIfChanged(join(dir, "state.json"), state);
}

/** Drops seen-URL entries older than `days` and spend entries older than 60 days. */
export function pruneState(state: State, now: Date, days = 30): void {
  const cutoff = now.getTime() - days * 86400_000;
  for (const [url, at] of Object.entries(state.seen)) if (Date.parse(at) < cutoff) delete state.seen[url];
  const spendCutoff = sdDate(now.getTime() - 60 * 86400_000);
  for (const day of Object.keys(state.spend)) if (day < spendCutoff) delete state.spend[day];
}
