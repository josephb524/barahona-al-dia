// Fetch and parse RSS 2.0 / Atom feeds into one normalized item shape.
// Source text is kept in memory only (never written to data/): the repo is public.
import { XMLParser } from "fast-xml-parser";

export type FeedMode = "tag" | "filter" | "local";

export type FeedSource = {
  id: string;
  name: string; // outlet name shown to readers
  homepage: string;
  url: string;
  mode: FeedMode;
};

export type FeedItem = {
  feedId: string;
  outlet: string;
  mode: FeedMode;
  title: string;
  url: string;
  publishedAt: string; // ISO
  text: string; // plain text, ≤4,000 chars, in memory only
  /** The article's photo URL on the outlet's own server (we link it, never copy it). */
  image?: string;
};

export type FeedResult = {
  source: FeedSource;
  ok: boolean;
  items: FeedItem[];
  error?: string;
};

export const USER_AGENT =
  "BarahonaAlDia/1.0 (+https://josephb524.github.io/barahona-al-dia/)";
const MAX_TEXT = 4000;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: true,
  processEntities: true,
  htmlEntities: true,
  isArray: (name) => ["item", "entry", "link", "category"].includes(name),
});

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú",
  Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú",
  ntilde: "ñ", Ntilde: "Ñ", uuml: "ü", Uuml: "Ü", iexcl: "¡", iquest: "¿",
  laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’",
  ndash: "–", mdash: "—", hellip: "…", middot: "·", deg: "°", ordm: "º", ordf: "ª",
};

/** Decodes the HTML entities that survive inside CDATA blocks. */
export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n = code[1] === "x" || code[1] === "X" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return NAMED_ENTITIES[code] ?? m;
  });
}

/** HTML → plain text: drops scripts/styles/tags, decodes entities, collapses space. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|iframe|noscript)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/h\d>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Drops tracking parameters and fragments so the same article dedupes. */
export function canonicalUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    u.hash = "";
    for (const key of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|mc_|ref$|amp$)/i.test(key)) u.searchParams.delete(key);
    }
    return u.toString();
  } catch {
    return null;
  }
}

function textOf(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) return textOf(v[0]);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("#text" in o) return textOf(o["#text"]);
  }
  return "";
}

function atomLink(links: unknown): string {
  if (!Array.isArray(links)) return textOf(links);
  const alt =
    links.find((l) => typeof l === "object" && l && (l as Record<string, string>)["@_rel"] === "alternate") ??
    links.find((l) => typeof l === "object" && l && !(l as Record<string, string>)["@_rel"]) ??
    links[0];
  if (typeof alt === "string") return alt;
  return (alt as Record<string, string> | undefined)?.["@_href"] ?? textOf(alt);
}

function toIso(raw: string): string | null {
  if (!raw) return null;
  const t = Date.parse(raw);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}

const JUNK_IMAGE = /gravatar|feedburner|emoji|wp-includes|pixel|spacer|1x1|doubleclick|facebook\.com\/tr|\.svg(\?|$)|\/ads?\//i;

/** Blogger serves tiny thumbnails (/s72-c/ or =s72-c); ask for a 1200 px version instead. */
export function upscaleImage(url: string): string {
  if (!/blogger\.googleusercontent\.com|bp\.blogspot\.com/.test(url)) return url;
  return url.replace(/\/s\d+(-c)?\//, "/s1200/").replace(/=s\d+(-c)?(?=$|[?#-])/, "=s1200");
}

function attrsOf(v: unknown): Record<string, string>[] {
  const list = Array.isArray(v) ? v : v ? [v] : [];
  return list.filter((x): x is Record<string, string> => typeof x === "object" && x !== null);
}

/** Picks the article photo: media:content → enclosure → media:thumbnail → first <img> in the body. */
export function pickImage(it: Record<string, any>, bodyHtml: string, baseUrl: string): string | undefined {
  const candidates: string[] = [];
  const media = attrsOf(it["media:content"])
    .filter((m) => !m["@_medium"] || m["@_medium"] === "image")
    .sort((a, b) => Number(b["@_width"] ?? 0) - Number(a["@_width"] ?? 0));
  candidates.push(...media.map((m) => m["@_url"] ?? ""));
  candidates.push(...attrsOf(it.enclosure).filter((e) => /^image\//.test(e["@_type"] ?? "")).map((e) => e["@_url"] ?? ""));
  candidates.push(...attrsOf(it["media:thumbnail"]).map((m) => m["@_url"] ?? ""));
  for (const [img] of [...bodyHtml.matchAll(/<img\b[^>]*>/gi)].slice(0, 5)) {
    const attr = (name: string) => new RegExp(`\\s${name}=["']([^"']+)["']`, "i").exec(img)?.[1];
    const srcset = attr("srcset") ?? attr("data-srcset");
    if (srcset) {
      const best = srcset
        .split(",")
        .map((part) => part.trim().split(/\s+/))
        .map(([u, w]) => ({ u: u ?? "", w: Number.parseInt(w ?? "0", 10) || 0 }))
        .sort((a, b) => b.w - a.w)[0];
      if (best?.u) candidates.push(best.u);
    }
    candidates.push(attr("data-src") ?? "", attr("src") ?? "");
  }
  for (const raw of candidates) {
    if (!raw || JUNK_IMAGE.test(raw)) continue;
    try {
      const u = new URL(decodeEntities(raw), baseUrl);
      if (u.protocol === "https:" || u.protocol === "http:") return upscaleImage(u.toString().replace(/^http:/, "https:"));
    } catch {
      /* try the next candidate */
    }
  }
  return undefined;
}

export function looksLikeHtml(body: string): boolean {
  const head = body.slice(0, 600).toLowerCase();
  return head.includes("<!doctype html") || head.includes("<html");
}

/** Parses an RSS 2.0 or Atom document. Throws on non-feed input. */
export function parseFeed(xml: string, source: FeedSource): FeedItem[] {
  if (looksLikeHtml(xml)) throw new Error("got an HTML page instead of a feed (bot check or error page)");
  const doc = parser.parse(xml) as Record<string, any>;
  const rssItems: any[] | undefined = doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item;
  const atomEntries: any[] | undefined = doc?.feed?.entry;
  if (!rssItems && !atomEntries) {
    if (doc?.rss?.channel || doc?.feed) return [];
    throw new Error("not an RSS or Atom feed");
  }

  const out: FeedItem[] = [];
  for (const it of rssItems ?? atomEntries ?? []) {
    const title = htmlToText(textOf(it.title)).replace(/\s+/g, " ").trim();
    const link = rssItems ? textOf(it.link) || textOf(it.guid) : atomLink(it.link);
    const url = canonicalUrl(link);
    const date =
      toIso(textOf(it.pubDate)) ??
      toIso(textOf(it.published)) ??
      toIso(textOf(it.updated)) ??
      toIso(textOf(it["dc:date"]));
    const body = textOf(it["content:encoded"]) || textOf(it.content) || textOf(it.description) || textOf(it.summary);
    if (!title || !url || !date) continue;
    const image = pickImage(it, body, url);
    out.push({
      feedId: source.id,
      outlet: source.name,
      mode: source.mode,
      title,
      url,
      publishedAt: date,
      text: htmlToText(body).slice(0, MAX_TEXT),
      ...(image ? { image } : {}),
    });
  }
  return out;
}

export async function fetchFeed(
  source: FeedSource,
  opts: { fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<FeedResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  try {
    const res = await fetchImpl(source.url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5" },
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20_000),
      redirect: "follow",
    });
    if (!res.ok) return { source, ok: false, items: [], error: `HTTP ${res.status}` };
    const body = await res.text();
    const items = parseFeed(body, source);
    // A feed with zero items is treated as broken: every feed we use always has items.
    if (items.length === 0) return { source, ok: false, items, error: "feed returned zero items" };
    return { source, ok: true, items };
  } catch (err) {
    return { source, ok: false, items: [], error: (err as Error)?.message ?? String(err) };
  }
}

export async function fetchAll(sources: FeedSource[], opts: { fetchImpl?: typeof fetch } = {}): Promise<FeedResult[]> {
  return Promise.all(sources.map((s) => fetchFeed(s, opts)));
}
