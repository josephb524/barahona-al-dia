// Builds the static site in outDir from stories + overrides. Design-independent: it
// prepares view models and writes files; the HTML lives in templates.ts, the CSS in site.css.
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CATEGORIES, sdDate, sdMonth, slugify, TIME_ZONE, type Category, type Overrides, type Story } from "./store.js";
import * as T from "./templates.js";

export const CONTACT_EMAIL = "eltercerelias3@hotmail.com";
const HOME_LIMIT = 60;
const HERE = dirname(fileURLToPath(import.meta.url));

export type SourceLinkVM = { outlet: string; url: string };
export type RowVM = {
  kind: "story" | "headline" | "sensitive";
  href: string; // relative to the page that shows the row, or absolute for outlets
  external: boolean;
  category: Category;
  headline: string;
  teaser?: string;
  sources: SourceLinkVM[]; // one link per outlet
  sourceCount: number; // articles
  outletCount: number;
  publishedAt: string;
  timeLabel: string;
  image?: PhotoVM;
  lead?: boolean;
};
export type PhotoVM = { url: string; outlet: string; articleUrl: string };
export type DayGroupVM = { dateKey: string; dayMonth: string; weekday: string; rows: RowVM[] };
export type SourceVM = { outlet: string; title: string; url: string };
export type StoryVM = {
  headline: string;
  summary: string;
  category: Category;
  categoryHref: string;
  publishedAt: string;
  dateLabel: string;
  sources: SourceVM[];
  outlets: SourceLinkVM[];
  primary: SourceVM;
  related: RowVM[];
  canonical: string;
  image?: PhotoVM;
};
export type PageMeta = {
  title: string;
  description: string;
  canonical: string;
  base: string; // prefix to the site root from this page ("", "../", or "/barahona-al-dia/")
  noindex?: boolean;
  ogType?: "website" | "article";
  ogImage: string;
  generatedAt: string;
  cssVersion: string;
};
export type NavVM = { months: { key: string; label: string; count: number }[]; categories: { name: Category; slug: string }[] };

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-DO", { timeZone: TIME_ZONE, ...o });
const dayMonthFmt = fmt({ day: "numeric", month: "long" });
const weekdayFmt = fmt({ weekday: "long" });
const dateYearFmt = fmt({ day: "numeric", month: "long", year: "numeric" });
const timeFmt = fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const monthFmt = fmt({ month: "long", year: "numeric" });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const timeLabel = (iso: string) => timeFmt.format(new Date(iso));
export const monthLabel = (month: string) => cap(monthFmt.format(new Date(`${month}-15T12:00:00-04:00`)));
export const categorySlug = (c: Category) => slugify(c);

type Prepared = { story: Story; headline: string; summary?: string };

function prepare(stories: Story[], overrides: Overrides): { visible: Prepared[]; removed: Story[] } {
  const removedIds = new Set(overrides.remove.map((r) => r.id));
  const corrections = new Map(overrides.correct.map((c) => [c.id, c]));
  const visible: Prepared[] = [];
  const removed: Story[] = [];
  for (const s of stories) {
    if (removedIds.has(s.id)) {
      removed.push(s);
      continue;
    }
    const c = corrections.get(s.id);
    visible.push({ story: s, headline: c?.headline ?? s.headline ?? "", summary: c?.summary ?? s.summary });
  }
  visible.sort((a, b) => b.story.publishedAt.localeCompare(a.story.publishedAt) || a.story.id.localeCompare(b.story.id));
  return { visible, removed };
}

const hasPage = (p: Prepared) => p.story.status === "summarized" && !!p.story.slug && !!p.summary && !!p.headline;

/** One link per outlet (its newest article in the story). */
function outletLinks(s: Story): SourceLinkVM[] {
  const byOutlet = new Map<string, SourceLinkVM & { at: string }>();
  for (const src of s.sources) {
    const prev = byOutlet.get(src.outlet);
    if (!prev || src.publishedAt > prev.at) byOutlet.set(src.outlet, { outlet: src.outlet, url: src.url, at: src.publishedAt });
  }
  return [...byOutlet.values()].sort((a, b) => a.at.localeCompare(b.at)).map(({ outlet, url }) => ({ outlet, url }));
}

function newestSource(s: Story) {
  return [...s.sources].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0]!;
}

function firstSentence(text: string, max = 200): string {
  const m = /^(.+?[.!?])(\s|$)/.exec(text);
  const s = (m?.[1] ?? text).trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

/** Outlet photos are shown only on non-crime, non-sensitive stories, and never for outlets that opted out. */
function photoFor(s: Story, noImage: Set<string>): PhotoVM | undefined {
  if (!s.image || s.sensitive || s.category === "Sucesos" || noImage.has(s.image.outlet)) return undefined;
  return s.image;
}

/** withDate: rows shown outside a day group (related stories) need the date, not just the time. */
function rowFor(p: Prepared, base: string, noImage: Set<string>, withDate = false): RowVM {
  const s = p.story;
  const sources = outletLinks(s);
  const when = withDate ? `${dateYearFmt.format(new Date(s.publishedAt))} · ${timeLabel(s.publishedAt)}` : timeLabel(s.publishedAt);
  const common = { category: s.category, sources, sourceCount: s.sources.length, outletCount: sources.length, publishedAt: s.publishedAt, timeLabel: when };
  if (hasPage(p)) {
    const image = photoFor(s, noImage);
    return { ...common, kind: "story", href: `${base}noticias/${s.slug}.html`, external: false, headline: p.headline, teaser: p.summary, ...(image ? { image } : {}) };
  }
  const src = newestSource(s);
  if (s.sensitive || !src.title) {
    return { ...common, kind: "sensitive", href: src.url, external: true, headline: `${s.category} en ${s.place}: nota de ${src.outlet}` };
  }
  const image = photoFor(s, noImage);
  return { ...common, kind: "headline", href: src.url, external: true, headline: src.title, ...(image ? { image } : {}) };
}

/** The first row with a photo in a list gets the large "lead" treatment. */
function withLead(rows: RowVM[]): RowVM[] {
  const i = rows.findIndex((r) => r.image);
  if (i >= 0) rows[i] = { ...rows[i]!, lead: true };
  return rows;
}

function groupByDay(rows: RowVM[]): DayGroupVM[] {
  const groups: DayGroupVM[] = [];
  for (const r of rows) {
    const key = sdDate(r.publishedAt);
    let g = groups[groups.length - 1];
    if (!g || g.dateKey !== key) {
      const d = new Date(r.publishedAt);
      g = { dateKey: key, dayMonth: dayMonthFmt.format(d), weekday: cap(weekdayFmt.format(d)), rows: [] };
      groups.push(g);
    }
    g.rows.push(r);
  }
  return groups;
}

function write(outDir: string, rel: string, content: string): void {
  const path = join(outDir, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function renderSite(opts: { stories: Story[]; overrides: Overrides; outDir: string; now: Date; siteUrl: string }): void {
  const { outDir, now, siteUrl } = opts;
  const { visible, removed } = prepare(opts.stories, opts.overrides);
  const noImage = new Set(opts.overrides.noImageOutlets);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  if (existsSync("static")) cpSync("static", outDir, { recursive: true });
  const css = readFileSync(join(HERE, "site.css"), "utf8");
  write(outDir, "assets/site.css", css);

  const generatedAt = now.toISOString();
  const cssVersion = createHash("sha1").update(css).digest("hex").slice(0, 8);
  const meta = (m: Omit<PageMeta, "ogImage" | "generatedAt" | "cssVersion">): PageMeta => ({ ...m, ogImage: `${siteUrl}og.png`, generatedAt, cssVersion });
  const monthKeys = [...new Set(visible.map((p) => sdMonth(p.story.publishedAt)))].sort().reverse();
  const nav: NavVM = {
    months: monthKeys.map((key) => ({ key, label: monthLabel(key), count: visible.filter((p) => sdMonth(p.story.publishedAt) === key).length })),
    categories: CATEGORIES.map((c) => ({ name: c, slug: categorySlug(c) })),
  };

  // Home
  write(
    outDir,
    "index.html",
    T.listPage(
      meta({
        title: "Barahona al Día · Noticias de Barahona, con sus fuentes",
        description: "Las noticias de la provincia Barahona, República Dominicana, reunidas cada 30 minutos con enlaces a cada fuente original.",
        canonical: siteUrl,
        base: "",
        ogType: "website",
      }),
      { groups: groupByDay(withLead(visible.slice(0, HOME_LIMIT).map((p) => rowFor(p, "", noImage)))), nav, active: "Todas", heading: null, showArchive: true },
    ),
  );

  // Category pages
  for (const c of CATEGORIES) {
    const rows = withLead(visible.filter((p) => p.story.category === c).slice(0, HOME_LIMIT).map((p) => rowFor(p, "../", noImage)));
    write(
      outDir,
      `categoria/${categorySlug(c)}.html`,
      T.listPage(
        meta({
          title: `${c} · Barahona al Día`,
          description: `Noticias de ${c.toLowerCase()} de la provincia Barahona, con sus fuentes.`,
          canonical: `${siteUrl}categoria/${categorySlug(c)}.html`,
          base: "../",
          ogType: "website",
        }),
        { groups: groupByDay(rows), nav, active: c, heading: { title: c, lede: "Noticias de la provincia Barahona en esta categoría." }, showArchive: true },
      ),
    );
  }

  // Archive
  for (const m of nav.months) {
    const rows = visible.filter((p) => sdMonth(p.story.publishedAt) === m.key).map((p) => rowFor(p, "../", noImage));
    write(
      outDir,
      `archivo/${m.key}.html`,
      T.listPage(
        meta({ title: `${m.label} · Archivo · Barahona al Día`, description: `Noticias de Barahona de ${m.label.toLowerCase()}.`, canonical: `${siteUrl}archivo/${m.key}.html`, base: "../" }),
        { groups: groupByDay(rows), nav, active: null, heading: { title: m.label, lede: `${m.count} noticias de la provincia Barahona.` }, showArchive: true },
      ),
    );
  }
  write(
    outDir,
    "archivo/index.html",
    T.archiveIndexPage(meta({ title: "Archivo mensual · Barahona al Día", description: "Archivo mensual de noticias de Barahona.", canonical: `${siteUrl}archivo/`, base: "../" }), nav),
  );

  // Story pages
  const pages = visible.filter(hasPage);
  for (const p of pages) {
    const s = p.story;
    const sources: SourceVM[] = [...s.sources]
      .sort((a, b) => a.publishedAt.localeCompare(b.publishedAt))
      .map((x) => ({ outlet: x.outlet, title: x.title || `Nota de ${x.outlet}`, url: x.url }));
    const canonical = `${siteUrl}noticias/${s.slug}.html`;
    const vm: StoryVM = {
      headline: p.headline,
      summary: p.summary!,
      category: s.category,
      categoryHref: `../categoria/${categorySlug(s.category)}.html`,
      publishedAt: s.publishedAt,
      dateLabel: `${dateYearFmt.format(new Date(s.publishedAt))} · ${timeLabel(s.publishedAt)}`,
      sources,
      outlets: outletLinks(s),
      primary: sources[0]!,
      related: pages
        .filter((o) => o.story.id !== s.id && o.story.category === s.category)
        .slice(0, 4)
        .map((o) => rowFor(o, "../", noImage, true)),
      canonical,
      ...(photoFor(s, noImage) ? { image: photoFor(s, noImage)! } : {}),
    };
    // Sucesos and sensitive stories never put names in previews that travel alone.
    const description = s.category === "Sucesos" || s.sensitive ? `${s.category} en ${s.place}. Resumen con enlaces a las fuentes.` : firstSentence(p.summary!);
    write(outDir, `noticias/${s.slug}.html`, T.storyPage(meta({ title: `${p.headline} · Barahona al Día`, description, canonical, base: "../", ogType: "article" }), vm, nav));
  }

  // Removed stories keep their URL with a calm, non-indexed notice.
  for (const s of removed.filter((x) => x.slug)) {
    write(
      outDir,
      `noticias/${s.slug}.html`,
      T.removedPage(meta({ title: "Noticia retirada · Barahona al Día", description: "Esta noticia ya no está disponible.", canonical: `${siteUrl}noticias/${s.slug}.html`, base: "../", noindex: true }), { email: CONTACT_EMAIL }, nav),
    );
  }

  // About, 404
  const outlets = [...new Map(opts.stories.flatMap((s) => s.sources).map((x) => [x.outlet, x.url])).entries()]
    .map(([outlet, url]) => ({ outlet, url: new URL(url).origin + "/" }))
    .sort((a, b) => a.outlet.localeCompare(b.outlet, "es"));
  write(
    outDir,
    "acerca.html",
    T.aboutPage(meta({ title: "Acerca · Barahona al Día", description: "Qué es Barahona al Día, cómo funciona y cómo pedir una corrección.", canonical: `${siteUrl}acerca.html`, base: "" }), { email: CONTACT_EMAIL, outlets }, nav),
  );
  write(outDir, "404.html", T.notFoundPage(meta({ title: "Página no encontrada · Barahona al Día", description: "", canonical: siteUrl, base: new URL(siteUrl).pathname, noindex: true }), nav));

  // RSS (summarized stories only: these are the links we want shared) and sitemap
  const ai = "Resumen elaborado con ayuda de inteligencia artificial a partir de las fuentes citadas.";
  const items = pages
    .slice(0, 30)
    .map((p) => {
      const url = `${siteUrl}noticias/${p.story.slug}.html`;
      const desc = `${p.summary}\n\nFuentes: ${outletLinks(p.story).map((o) => o.outlet).join(", ")}. ${ai}`;
      return `<item><title>${xmlEsc(p.headline)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><category>${xmlEsc(p.story.category)}</category><pubDate>${new Date(p.story.publishedAt).toUTCString()}</pubDate><description>${xmlEsc(desc)}</description></item>`;
    })
    .join("\n");
  write(
    outDir,
    "feed.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Barahona al Día</title><link>${siteUrl}</link><atom:link href="${siteUrl}feed.xml" rel="self" type="application/rss+xml"/><description>Noticias de la provincia Barahona, República Dominicana, con sus fuentes.</description><language>es-DO</language><lastBuildDate>${now.toUTCString()}</lastBuildDate>\n${items}\n</channel></rss>\n`,
  );
  const urls = [
    siteUrl,
    `${siteUrl}acerca.html`,
    `${siteUrl}archivo/`,
    ...nav.months.map((m) => `${siteUrl}archivo/${m.key}.html`),
    ...CATEGORIES.map((c) => `${siteUrl}categoria/${categorySlug(c)}.html`),
    ...pages.map((p) => `${siteUrl}noticias/${p.story.slug}.html`),
  ];
  write(outDir, "sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${xmlEsc(u)}</loc></url>`).join("\n")}\n</urlset>\n`);
  write(outDir, ".nojekyll", "");
}
