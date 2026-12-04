import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { XMLParser } from "fast-xml-parser";
import { describe, expect, it } from "vitest";
import type { FeedItem } from "./feeds.js";
import type { ChatJsonRequest, LlmClient } from "./llm/fireworks.js";
import { renderSite } from "./render.js";
import type { Story } from "./store.js";
import { summarize } from "./summarize.js";
import { mergeAllowed, triage } from "./triage.js";

/** A fake client that returns the given answers in order (no network). */
function stubClient(answers: unknown[]): LlmClient & { calls: string[] } {
  const calls: string[] = [];
  return {
    model: "stub",
    calls,
    async chatJson<T>(req: ChatJsonRequest<T>) {
      calls.push(req.user);
      const next = answers.shift();
      return { data: req.schema.parse(next), usage: { promptTokens: 10, completionTokens: 10, costUsd: 0.00001 } };
    },
  };
}

const item = (n: number, title: string, text: string, publishedAt = "2026-12-04T15:00:00.000Z"): FeedItem => ({
  feedId: "t",
  outlet: `Medio ${n}`,
  mode: "tag",
  title,
  url: `https://example.com/${n}`,
  publishedAt,
  text,
});

const story = (over: Partial<Story> = {}): Story => ({
  id: "2026-12-04-aaaa1111",
  slug: "2026-12-04-incendio-en-villa-central",
  createdAt: "2026-12-04T15:00:00.000Z",
  publishedAt: "2026-12-04T14:00:00.000Z",
  updatedAt: "2026-12-04T15:00:00.000Z",
  category: "Comunidad",
  status: "summarized",
  attempts: 0,
  sensitive: false,
  place: "Barahona",
  headline: "Incendio afecta 12 viviendas en Villa Central",
  summary: "Un incendio afectó 12 viviendas en Villa Central, según los bomberos.",
  sources: [{ outlet: "CDN", title: "Fuego en Villa Central", url: "https://example.com/s1", publishedAt: "2026-12-04T14:00:00.000Z", feedId: "cdn", mode: "tag" }],
  needsResummary: false,
  lastViolations: [],
  ...over,
});

const story_ = (over: Partial<Story> = {}): Story => story(over);

describe("mergeAllowed", () => {
  it("needs a shared specific within 48 hours, and two for Sucesos", () => {
    const a = "Incendio afecta 12 viviendas en Villa Central";
    const b = "Bomberos sofocan fuego que dañó 12 casas en Villa Central";
    expect(mergeAllowed(a, "2026-12-04T10:00:00Z", b, "2026-12-04T12:00:00Z", "Comunidad")).toBe(true);
    expect(mergeAllowed(a, "2026-12-04T10:00:00Z", b, "2026-12-07T12:00:00Z", "Comunidad")).toBe(false);
    expect(mergeAllowed("Apresan a un hombre en Barahona", "2026-12-04T10:00:00Z", "Arrestan a joven en Barahona", "2026-12-04T11:00:00Z", "Sucesos")).toBe(false);
  });
});

describe("triage", () => {
  it("maps short labels back to items, applies the merge guard and skips unanswered items", async () => {
    const c1 = item(1, "Inauguran parque en Polo", "El parque de Polo costó RD$5 millones.");
    const c2 = item(2, "Incendio daña 12 casas en Villa Central", "Los bomberos informaron que 12 viviendas fueron afectadas en Villa Central.");
    const c3 = item(3, "Nuevo liceo en Cabral", "El liceo de Cabral abrirá en enero.");
    const c4 = item(4, "Sin respuesta", "Texto.");
    const client = stubClient([
      {
        items: [
          { id: "C1", relevant: true, category: "Gobierno y obras", same_as: null },
          { id: "C2", relevant: true, category: "Comunidad", same_as: "S1" },
          { id: "C3", relevant: true, category: "Educación", same_as: "C1" }, // nothing in common: rejected
        ],
      },
    ]);
    const { decisions } = await triage(client, [c1, c2, c3, c4], [story()], AbortSignal.timeout(5000));
    expect(decisions.get(c1.url)).toEqual({ relevant: true, category: "Gobierno y obras", sameAs: null });
    expect(decisions.get(c2.url)?.sameAs).toEqual({ kind: "story", id: "2026-12-04-aaaa1111" });
    expect(decisions.get(c3.url)?.sameAs).toBeNull();
    expect(decisions.has(c4.url)).toBe(false);
    expect(client.calls[0]).toContain("C1 | Medio 1");
    expect(client.calls[0]).toContain("S1 |");
  });
});

describe("summarize", () => {
  const sources = [{ outlet: "CDN", title: "Inauguran parque en Polo", text: "El Ayuntamiento de Polo inauguró un parque que costó RD$5 millones, informó el alcalde." }];
  it("retries once with the violations listed, then accepts a clean answer", async () => {
    const client = stubClient([
      { headline: "Polo estrena parque", summary: "El alcalde Pedro Gómez inauguró un parque en Polo que costó RD$7 millones." },
      { headline: "Polo estrena parque", summary: "El Ayuntamiento de Polo inauguró un parque que costó RD$5 millones, según el alcalde." },
    ]);
    const r = await summarize(client, { category: "Gobierno y obras", sensitive: false, sources }, AbortSignal.timeout(5000));
    expect(r.ok).toBe(true);
    expect(client.calls).toHaveLength(2);
    expect(client.calls[1]).toContain("Pedro Gómez");
    expect(client.calls[1]).toContain("RD$7 millones");
  });
  it("gives up after the retry still fails", async () => {
    const bad = { headline: "Polo estrena parque", summary: "El alcalde Pedro Gómez inauguró un parque en Polo que costó RD$7 millones." };
    const r = await summarize(stubClient([bad, bad]), { category: "Gobierno y obras", sensitive: false, sources }, AbortSignal.timeout(5000));
    expect(r.ok).toBe(false);
  });
});

describe("renderSite — photos and whole-card links", () => {
  const photo = (outlet = "CDN") => ({ url: "https://cdn.example.com/foto.jpg", outlet, articleUrl: "https://example.com/s1" });
  const build = (stories: Story[], noImageOutlets: string[] = []) => {
    const out = mkdtempSync(join(tmpdir(), "bad-photo-"));
    renderSite({ stories, overrides: { remove: [], correct: [], block: [], noImageOutlets }, outDir: out, now: new Date("2026-12-04T21:30:00Z"), siteUrl: "https://josephb524.github.io/barahona-al-dia/" });
    return { home: readFileSync(join(out, "index.html"), "utf8"), story: (slug: string) => readFileSync(join(out, `noticias/${slug}.html`), "utf8") };
  };
  it("shows the credited outlet photo, makes the card one link, and leads with the first photo", () => {
    const { home, story } = build([story_({ image: photo() })]);
    expect(home).toContain('src="https://cdn.example.com/foto.jpg"');
    expect(home).toContain("Foto: CDN");
    expect(home).toContain('referrerpolicy="no-referrer"');
    expect(home).toMatch(/class="story-row has-image lead"/);
    expect(home).toContain('class="row-headline stretched"');
    const page = story("2026-12-04-incendio-en-villa-central");
    expect(page).toContain('class="article-figure"');
    expect(page).toContain('og:image" content="https://josephb524.github.io/barahona-al-dia/og.png"'); // previews never use outlet photos
  });
  it("never shows photos on Sucesos, sensitive stories or opted-out outlets", () => {
    expect(build([story_({ image: photo(), category: "Sucesos" })]).home).not.toContain("cdn.example.com/foto.jpg");
    expect(build([story_({ image: photo(), sensitive: true })]).home).not.toContain("cdn.example.com/foto.jpg");
    expect(build([story_({ image: photo("CDN") })], ["CDN"]).home).not.toContain("cdn.example.com/foto.jpg");
  });
});

describe("renderSite", () => {
  it("escapes hostile feed text, writes a parseable feed and a noindex page for removed stories", () => {
    const out = mkdtempSync(join(tmpdir(), "bad-site-"));
    const hostile = story({
      id: "2026-12-04-bbbb2222",
      slug: undefined,
      status: "guard_failed",
      headline: undefined,
      summary: undefined,
      sources: [{ outlet: "Medio", title: '<img src=x onerror="alert(1)">Titular', url: "https://example.com/h", publishedAt: "2026-12-04T13:00:00.000Z", feedId: "t", mode: "tag" }],
    });
    const removed = story({ id: "2026-12-03-cccc3333", slug: "2026-12-03-nota-retirada", publishedAt: "2026-12-03T10:00:00.000Z" });
    renderSite({
      stories: [story(), hostile, removed],
      overrides: { remove: [{ id: removed.id }], correct: [], block: [], noImageOutlets: [] },
      outDir: out,
      now: new Date("2026-12-04T21:30:00Z"),
      siteUrl: "https://josephb524.github.io/barahona-al-dia/",
    });
    const home = readFileSync(join(out, "index.html"), "utf8");
    expect(home).not.toContain("<img src=x");
    expect(home).toContain("&lt;img src=x");
    expect(home).toContain("noticias/2026-12-04-incendio-en-villa-central.html");
    expect(existsSync(join(out, "noticias/2026-12-04-incendio-en-villa-central.html"))).toBe(true);
    const retired = readFileSync(join(out, "noticias/2026-12-03-nota-retirada.html"), "utf8");
    expect(retired).toMatch(/<meta name="robots" content="noindex/);
    expect(home).not.toContain("2026-12-03-nota-retirada");
    const feed = new XMLParser().parse(readFileSync(join(out, "feed.xml"), "utf8"));
    const items = [feed.rss.channel.item].flat();
    expect(items).toHaveLength(1);
    expect(items[0].link).toBe("https://josephb524.github.io/barahona-al-dia/noticias/2026-12-04-incendio-en-villa-central.html");
    expect(items[0].description).toContain("inteligencia artificial");
  });
});

describe("time labels", () => {
  it("uses 12-hour time with a. m. / p. m. in Santo Domingo, kept on one line", async () => {
    const { timeLabel } = await import("./render.js");
    expect(timeLabel("2026-12-04T23:51:00Z")).toBe("7:51\u00a0p.\u00a0m.");
    expect(timeLabel("2026-12-04T13:05:00Z")).toBe("9:05\u00a0a.\u00a0m.");
  });
});
