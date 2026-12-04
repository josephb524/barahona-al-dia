import { describe, expect, it } from "vitest";
import { canonicalUrl, fetchFeed, htmlToText, parseFeed, pickImage, type FeedSource } from "./feeds.js";

const SOURCE: FeedSource = { id: "t", name: "Prueba", homepage: "https://example.com/", url: "https://example.com/feed", mode: "tag" };

// Synthetic feeds (not outlet content).
const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel><title>Prueba</title>
<item>
  <title>Inauguran parque en Barahona &amp; Polo</title>
  <link>https://example.com/nota-1?utm_source=rss&amp;id=7#comentarios</link>
  <pubDate>Thu, 03 Dec 2026 14:00:00 +0000</pubDate>
  <description><![CDATA[<p>Resumen corto</p>]]></description>
  <content:encoded><![CDATA[<p>El parque fue inaugurado en Barahona.</p><script>alert(1)</script><p>Asistieron vecinos &aacute;vidos.</p>]]></content:encoded>
</item>
<item><title>Sin enlace</title><pubDate>Thu, 03 Dec 2026 14:00:00 +0000</pubDate></item>
</channel></rss>`;

const ATOM = `<?xml version="1.0"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Prueba</title>
<entry>
  <title type="html">Nota de Atom</title>
  <link rel="replies" href="https://example.com/c"/>
  <link rel="alternate" href="https://example.com/atom-1"/>
  <published>2026-12-03T10:00:00-04:00</published>
  <content type="html">&lt;p&gt;Texto de la nota&lt;/p&gt;</content>
</entry></feed>`;

describe("parseFeed", () => {
  it("parses RSS 2.0 with content:encoded, entities and tracking params", () => {
    const items = parseFeed(RSS, SOURCE);
    expect(items).toHaveLength(1);
    const it0 = items[0]!;
    expect(it0.title).toBe("Inauguran parque en Barahona & Polo");
    expect(it0.url).toBe("https://example.com/nota-1?id=7");
    expect(it0.publishedAt).toBe("2026-12-03T14:00:00.000Z");
    expect(it0.text).toContain("El parque fue inaugurado en Barahona.");
    expect(it0.text).toContain("ávidos");
    expect(it0.text).not.toContain("alert");
  });
  it("parses Atom and picks the alternate link", () => {
    const items = parseFeed(ATOM, SOURCE);
    expect(items[0]?.url).toBe("https://example.com/atom-1");
    expect(items[0]?.text).toBe("Texto de la nota");
  });
  it("rejects an HTML page (bot check) instead of a feed", () => {
    expect(() => parseFeed("<!DOCTYPE html><html><body>Just a moment...</body></html>", SOURCE)).toThrow(/HTML/);
  });
});

describe("pickImage", () => {
  const base = "https://example.com/nota";
  it("prefers the widest media:content image", () => {
    const it0 = { "media:content": [{ "@_url": "https://cdn.example.com/a-200.jpg", "@_width": "200" }, { "@_url": "https://cdn.example.com/a-900.jpg", "@_width": "900" }] };
    expect(pickImage(it0, "", base)).toBe("https://cdn.example.com/a-900.jpg");
  });
  it("upscales Blogger thumbnails", () => {
    const it0 = { "media:thumbnail": { "@_url": "https://blogger.googleusercontent.com/img/b/R29v/AVvX/s72-c/foto.jpg" } };
    expect(pickImage(it0, "", base)).toBe("https://blogger.googleusercontent.com/img/b/R29v/AVvX/s1200/foto.jpg");
    const it1 = { "media:thumbnail": { "@_url": "https://blogger.googleusercontent.com/img/a/AVvX=s72-c" } };
    expect(pickImage(it1, "", base)).toBe("https://blogger.googleusercontent.com/img/a/AVvX=s1200");
  });
  it("takes the largest srcset entry from the body and skips junk images", () => {
    const html = `<img src="https://s.w.org/images/core/emoji/15/svg/1f600.svg"><img src="/up/foto-355x200.jpg" srcset="/up/foto.jpg 1024w, /up/foto-355x200.jpg 355w">`;
    // the first <img> is an emoji: skipped, the article photo after it is used
    expect(pickImage({}, html, base)).toBe("https://example.com/up/foto.jpg");
    const html2 = `<p>x</p><img src="/up/foto-355x200.jpg" srcset="/up/foto.jpg 1024w, /up/foto-355x200.jpg 355w">`;
    expect(pickImage({}, html2, base)).toBe("https://example.com/up/foto.jpg");
  });
  it("only returns http(s) URLs, upgraded to https", () => {
    expect(pickImage({}, `<img src="javascript:alert(1)">`, base)).toBeUndefined();
    expect(pickImage({}, `<img src="http://cdn.example.com/f.jpg">`, base)).toBe("https://cdn.example.com/f.jpg");
  });
  it("is filled in by parseFeed", () => {
    const rss = `<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>x</title><item><title>Nota</title><link>https://example.com/n1</link><pubDate>Thu, 03 Dec 2026 14:00:00 +0000</pubDate><media:content medium="image" width="450" url="https://cdn.example.com/n1.jpg"/><description>Texto</description></item></channel></rss>`;
    expect(parseFeed(rss, SOURCE)[0]?.image).toBe("https://cdn.example.com/n1.jpg");
  });
});

describe("helpers", () => {
  it("keeps only http(s) links", () => {
    expect(canonicalUrl("javascript:alert(1)")).toBeNull();
    expect(canonicalUrl("https://a.com/x?fbclid=1&p=2")).toBe("https://a.com/x?p=2");
  });
  it("turns HTML into plain text", () => {
    expect(htmlToText("<p>Uno</p><p>Dos&nbsp;y&#233;</p>")).toBe("Uno\nDos yé");
  });
});

describe("fetchFeed", () => {
  it("marks a feed with zero items as failed", async () => {
    const empty = `<rss version="2.0"><channel><title>x</title></channel></rss>`;
    const res = await fetchFeed(SOURCE, { fetchImpl: async () => new Response(empty, { status: 200 }) });
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/zero items/);
  });
  it("marks an HTTP error as failed", async () => {
    const res = await fetchFeed(SOURCE, { fetchImpl: async () => new Response("no", { status: 403 }) });
    expect(res).toMatchObject({ ok: false, error: "HTTP 403" });
  });
});
