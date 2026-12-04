// HTML templates for the chosen design: round 3 "A · En claro" (sea blue / larimar),
// design/codex-review/round-3/A-*.html. CSS lives in src/site.css (copied to assets/).
import type { Category } from "./store.js";
import type { DayGroupVM, NavVM, PageMeta, PhotoVM, RowVM, SourceLinkVM, StoryVM } from "./render.js";
import { TIME_ZONE } from "./store.js";

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const AI_LINE = "Resumen elaborado con ayuda de inteligencia artificial a partir de las fuentes citadas.";
const root = (base: string) => base || "./";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const editionDate = new Intl.DateTimeFormat("es-DO", { timeZone: TIME_ZONE, day: "numeric", month: "short", year: "numeric" });
const editionTime = new Intl.DateTimeFormat("es-DO", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

const BRAND_MARK = `<svg class="brand-mark" viewBox="0 0 24 28" fill="none" aria-hidden="true"><path d="M3 2h7v24H3zM14 2h7v7h-7zM14 13h7v13h-7z" fill="currentColor"/></svg>`;

// Replaces the server-rendered day label with "Hoy" / "Ayer" in the reader's Santo Domingo day,
// so labels stay right between rebuilds. Without JS the absolute date stays.
const DAY_SCRIPT = `<script>(function(){var f=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Santo_Domingo"});var t=f.format(new Date()),y=f.format(new Date(Date.now()-864e5));document.querySelectorAll("[data-day]").forEach(function(h){var d=h.getAttribute("data-day"),tm=h.parentNode.querySelector("time");if(d===t||d===y){if(tm)tm.textContent=h.textContent;h.textContent=d===t?"Hoy":"Ayer";}});})();</script>`;

// Scrolls the category strip so the current category is visible on phones (no vertical scroll).
const NAV_SCRIPT = `<script>document.querySelectorAll(".categories").forEach(function(n){var c=n.querySelector('[aria-current="page"]');if(!c||n.scrollWidth<=n.clientWidth)return;var b=n.getBoundingClientRect(),i=c.getBoundingClientRect();if(i.left<b.left||i.right>b.right-24)n.scrollLeft+=i.left-b.left-16;});</script>`;

function head(m: PageMeta): string {
  const css = `${m.base}assets/site.css?v=${m.cssVersion}`;
  return `<!doctype html>
<html lang="es-DO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="theme-color" content="#08758A">
<title>${esc(m.title)}</title>${m.description ? `<meta name="description" content="${esc(m.description)}">` : ""}
<meta name="robots" content="${m.noindex ? "noindex" : "index,follow"}"><link rel="canonical" href="${esc(m.canonical)}">
<meta property="og:site_name" content="Barahona al Día"><meta property="og:locale" content="es_DO"><meta property="og:type" content="${m.ogType ?? "website"}"><meta property="og:title" content="${esc(m.title.replace(/ · Barahona al Día$/, ""))}">${m.description ? `<meta property="og:description" content="${esc(m.description)}">` : ""}<meta property="og:url" content="${esc(m.canonical)}"><meta property="og:image" content="${esc(m.ogImage)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${m.base}favicon.svg" type="image/svg+xml"><link rel="alternate" type="application/rss+xml" title="Barahona al Día" href="${m.base}feed.xml"><link rel="stylesheet" href="${css}">
</head>`;
}

function masthead(m: PageMeta, current: "archivo" | "acerca" | null = null): string {
  const d = new Date(m.generatedAt);
  return `<a class="skip" href="#contenido">Saltar al contenido</a><div class="masthead-band"><header class="masthead wrap"><div class="brand-row"><div><a class="brand" href="${root(m.base)}">${BRAND_MARK}<span class="brand-name">Barahona al Día</span></a><p class="tagline">Noticias de Barahona, con sus fuentes.</p></div><nav class="utility" aria-label="Enlaces principales"><a href="${m.base}archivo/"${current === "archivo" ? ' aria-current="page"' : ""}>Archivo mensual</a><a href="${m.base}acerca.html"${current === "acerca" ? ' aria-current="page"' : ""}>Acerca</a></nav></div><div class="edition"><span><span class="place">Provincia de Barahona · </span>${esc(editionDate.format(d))}</span><span>Actualizado a las <time datetime="${m.generatedAt}">${editionTime.format(d)}</time><span class="zone"> · Santo Domingo</span></span></div></header></div>`;
}

function categoryNav(m: PageMeta, nav: NavVM, active: Category | "Todas" | null): string {
  const item = (name: string, href: string) =>
    `<a href="${href}" data-category="${esc(name)}"${active === name ? ' aria-current="page"' : ""}>${esc(name)}</a>`;
  return `<div class="category-shell"><div class="category-wrap wrap"><nav class="categories" aria-label="Categorías">${item("Todas", root(m.base))}${nav.categories
    .map((c) => item(c.name, `${m.base}categoria/${c.slug}.html`))
    .join("")}</nav></div></div>${NAV_SCRIPT}`;
}

function footer(m: PageMeta): string {
  return `<footer class="footer"><div class="wrap footer-inner"><p>Barahona al Día · Provincia de Barahona</p><p>Hora de Santo Domingo</p><a href="${m.base}acerca.html">Acerca de este proyecto</a></div></footer>`;
}

function chips(links: SourceLinkVM[]): string {
  return `<div class="source-chips">${links.map((s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.outlet)}</a>`).join("")}</div>`;
}

function sourceCount(articles: number, outlets: number): string {
  return articles > outlets ? `${plural(articles, "fuente", "fuentes")} · ${plural(outlets, "medio", "medios")}` : plural(articles, "fuente", "fuentes");
}

/** Blogger serves any size: ask for a small file for thumbnails (other outlets have one size). */
export function sizedImage(url: string, px: number): string {
  if (!/blogger\.googleusercontent\.com|bp\.blogspot\.com/.test(url)) return url;
  return url.replace(/\/s\d+(-c)?\//, `/s${px}/`).replace(/=s\d+(-c)?(?=$|[?#-])/, `=s${px}`);
}

/** Photo from the outlet's own server (never copied), always credited; hidden if it fails to load. */
function figure(img: PhotoVM, cls: string, w: number, h: number, eager = false): string {
  const src = sizedImage(img.url, eager ? 1200 : 400);
  return `<figure class="${cls}"><img src="${esc(src)}" alt="" width="${w}" height="${h}" loading="${eager ? "eager" : "lazy"}" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"><figcaption>Foto: ${esc(img.outlet)}</figcaption></figure>`;
}

// The headline link is stretched over the whole card (CSS ::after), so tapping anywhere on
// the card opens the summary; source chips and the outlet link sit above it and stay tappable.
function row(r: RowVM): string {
  const meta = `<div class="row-meta"><span class="category-label">${esc(r.category)}</span><time datetime="${r.publishedAt}">${esc(r.timeLabel)}</time></div>`;
  const sources = `<div class="row-sources"><span class="source-count">${sourceCount(r.sourceCount, r.outletCount)}</span>${chips(r.sources)}</div>`;
  const photo = r.image ? (r.lead ? figure(r.image, "row-figure lead-figure", 1200, 675, true) : figure(r.image, "row-figure", 240, 240)) : "";
  let text: string;
  if (r.kind === "story") {
    text = `<h3><a class="row-headline stretched" href="${esc(r.href)}">${esc(r.headline)}</a></h3>${r.teaser ? `<p class="teaser">${esc(r.teaser)}</p>` : ""}<span class="disclosure" aria-hidden="true">Leer resumen <b>→</b></span>`;
  } else if (r.kind === "headline") {
    text = `<h3><a class="row-headline original-title stretched" href="${esc(r.href)}" rel="noopener">${esc(r.headline)}</a></h3><p class="external-note"><span class="small-tag">Titular original</span><a href="${esc(r.href)}" rel="noopener">Leer en ${esc(r.sources[r.sources.length - 1]?.outlet ?? "el medio")}</a></p>`;
  } else {
    text = `<h3><a class="row-headline stretched" href="${esc(r.href)}" rel="noopener">${esc(r.headline)}</a></h3>`;
  }
  const body = photo ? `<div class="row-body with-figure"><div class="row-text">${text}</div>${photo}</div>` : `<div class="row-body"><div class="row-text">${text}</div></div>`;
  const cls = ["story-row", r.kind === "sensitive" ? "sensitive" : "", r.image ? "has-image" : "", r.lead ? "lead" : ""].filter(Boolean).join(" ");
  return `<article class="${cls}" data-topic="${esc(r.category)}">${meta}${body}${sources}</article>`;
}

function days(groups: DayGroupVM[]): string {
  if (groups.length === 0) return `<p class="filter-empty">Todavía no hay noticias en esta sección.</p>`;
  return groups
    .map(
      (g) =>
        `<section class="day" id="dia-${g.dateKey}" aria-labelledby="titulo-${g.dateKey}"><div class="day-heading"><h2 id="titulo-${g.dateKey}" data-day="${g.dateKey}">${esc(g.dayMonth)}</h2><time datetime="${g.dateKey}">${esc(g.weekday)}</time></div><div class="day-items">${g.rows.map(row).join("")}</div></section>`,
    )
    .join("");
}

function archiveBlock(m: PageMeta, nav: NavVM): string {
  if (nav.months.length === 0) return "";
  return `<section id="archivo" class="archive" aria-labelledby="archivo-title"><h2 id="archivo-title">Archivo mensual</h2><nav class="archive-links" aria-label="Meses del archivo">${nav.months
    .map((mo) => `<a href="${m.base}archivo/${mo.key}.html">${esc(mo.label)}</a>`)
    .join("")}</nav></section>`;
}

export function listPage(
  m: PageMeta,
  d: { groups: DayGroupVM[]; nav: NavVM; active: Category | "Todas" | null; heading: { title: string; lede: string } | null; showArchive: boolean },
): string {
  const top = d.heading
    ? `<h1 class="page-title">${esc(d.heading.title)}</h1><p class="page-lede">${esc(d.heading.lede)}</p>`
    : `<div class="feed-top"><h1 class="sr-only">Noticias de Barahona</h1></div>`;
  return `${head(m)}<body class="home-page">${masthead(m)}${categoryNav(m, d.nav, d.active)}<main id="contenido" class="wrap">${top}${days(d.groups)}${d.showArchive ? archiveBlock(m, d.nav) : ""}</main>${footer(m)}${DAY_SCRIPT}</body></html>\n`;
}

export function archiveIndexPage(m: PageMeta, nav: NavVM): string {
  const list = nav.months.length
    ? `<ul class="month-list">${nav.months.map((mo) => `<li><a href="${mo.key}.html">${esc(mo.label)} <span>${plural(mo.count, "noticia", "noticias")}</span></a></li>`).join("")}</ul>`
    : `<p class="filter-empty">Todavía no hay meses en el archivo.</p>`;
  return `${head(m)}<body class="home-page">${masthead(m, "archivo")}${categoryNav(m, nav, null)}<main id="contenido" class="wrap"><h1 class="page-title">Archivo mensual</h1><p class="page-lede">Todas las noticias publicadas, por mes.</p>${list}</main>${footer(m)}</body></html>\n`;
}

export function storyPage(m: PageMeta, s: StoryVM, nav: NavVM): string {
  const enc = encodeURIComponent;
  const mailto = `mailto:eltercerelias3@hotmail.com?subject=${enc(`Corrección: ${s.headline}`)}&body=${enc(`Noticia: ${s.canonical}\n\n`)}`;
  const sourceList = s.sources
    .map((x) => `<li><a href="${esc(x.url)}" rel="noopener"><span class="source-outlet">${esc(x.outlet)}</span><span class="source-title">${esc(x.title)}</span></a></li>`)
    .join("");
  const related = s.related.length
    ? `<section class="related" aria-labelledby="relacionadas"><div class="section-heading"><h2 id="relacionadas">Más de ${esc(s.category)}</h2></div>${s.related.map(row).join("")}</section>`
    : "";
  return `${head(m)}<body class="story-page">${masthead(m)}${categoryNav(m, nav, s.category)}<main id="contenido" class="wrap"><a class="back-link" href="${root(m.base)}">Todas las noticias</a><div class="article-layout"><article class="article-main"><div class="article-meta" data-topic="${esc(s.category)}"><a class="category-label" href="${esc(s.categoryHref)}">${esc(s.category)}</a><time datetime="${s.publishedAt}">${esc(s.dateLabel)}</time></div><h1 class="article-title">${esc(s.headline)}</h1><div class="article-sources"><span class="source-count">${sourceCount(s.sources.length, s.outlets.length)}</span>${chips(s.outlets)}</div>${s.image ? `<figure class="article-figure"><img src="${esc(s.image.url)}" alt="" width="1200" height="675" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('figure').remove()"><figcaption>Foto: <a href="${esc(s.image.articleUrl)}" rel="noopener">${esc(s.image.outlet)}</a></figcaption></figure>` : ""}<div class="article-summary"><p>${esc(s.summary)}</p></div><a class="primary" href="${esc(s.primary.url)}" rel="noopener">Leer la nota completa en ${esc(s.primary.outlet)}</a><p class="disclaimer">${AI_LINE}</p><a class="correction" href="${esc(mailto)}">¿Ves un error? Escríbenos</a><nav class="share" aria-label="Compartir noticia"><span>Compartir</span><a href="${esc(`https://wa.me/?text=${enc(`${s.headline} ${s.canonical}`)}`)}" rel="noopener">WhatsApp</a><a href="${esc(`https://www.facebook.com/sharer/sharer.php?u=${enc(s.canonical)}`)}" rel="noopener">Facebook</a></nav></article><section class="sources-panel" aria-labelledby="fuentes"><div class="section-heading"><h2 id="fuentes">Fuentes</h2><span>${plural(s.sources.length, "nota original", "notas originales")}</span></div><ul class="source-list">${sourceList}</ul></section></div>${related}</main>${footer(m)}</body></html>\n`;
}

function stateShell(m: PageMeta, nav: NavVM, label: string, content: string, current: "archivo" | "acerca" | null = null): string {
  return `${head(m)}<body class="states-page">${masthead(m, current)}${categoryNav(m, nav, null)}<main id="contenido" class="wrap"><section class="state-block"><p class="state-label">${esc(label)}</p><div class="state-content">${content}</div></section></main>${footer(m)}</body></html>\n`;
}

export function removedPage(m: PageMeta, d: { email: string }, nav: NavVM): string {
  return stateShell(
    m,
    nav,
    "Noticia retirada",
    `<h1>Esta noticia ya no está disponible.</h1><p>El contenido fue retirado de Barahona al Día.</p><div class="state-actions"><a class="primary" href="${root(m.base)}">Volver a las noticias</a><a href="mailto:${esc(d.email)}?subject=${encodeURIComponent("Consulta sobre una noticia retirada")}">Escríbenos</a></div>`,
  );
}

export function notFoundPage(m: PageMeta, nav: NavVM): string {
  return stateShell(
    m,
    nav,
    "Página no encontrada · 404",
    `<h1>No encontramos esta página.</h1><p>Puedes volver a las noticias o consultar el archivo mensual.</p><div class="state-actions"><a class="primary" href="${m.base}">Ver las noticias</a><a href="${m.base}archivo/">Archivo mensual</a></div>`,
  );
}

export function aboutPage(m: PageMeta, d: { email: string; outlets: SourceLinkVM[] }, nav: NavVM): string {
  const mail = `mailto:${d.email}?subject=${encodeURIComponent("Corrección o retirada en Barahona al Día")}`;
  return stateShell(
    m,
    nav,
    "Acerca",
    `<h1>Barahona, con sus fuentes.</h1><p>Barahona al Día reúne noticias de la provincia de Barahona, República Dominicana, publicadas por distintos medios. Un lugar para saber qué pasa en la provincia, estés donde estés.</p>
<div class="about-grid"><div><h2>Cómo funciona</h2><p>Cada 30 minutos recopilamos noticias de Barahona de los medios dominicanos. Reunimos las notas sobre un mismo hecho en una sola noticia y elaboramos un resumen breve y neutral. Las fuentes originales siempre están visibles y enlazadas.</p></div><div><h2>Resúmenes con ayuda de IA</h2><p>Los resúmenes se elaboran con ayuda de inteligencia artificial a partir de las fuentes citadas, y cada dato se comprueba automáticamente contra esas fuentes antes de publicarse. Si un resumen no pasa la comprobación, mostramos solo el titular original y el enlace al medio. Para la información completa, lee siempre la nota original.</p></div></div>
<div class="about-grid"><div><h2>Correcciones y retiradas</h2><p>Para señalar un error o solicitar la retirada de una noticia, escríbenos indicando la noticia y el motivo. Respondemos a familias y medios con prioridad.</p><a class="correction" href="${esc(mail)}">${esc(d.email)}</a></div><div><h2>Medios citados</h2><div class="outlets">${d.outlets.map((o) => `<a href="${esc(o.url)}" rel="noopener">${esc(o.outlet)}</a>`).join("")}</div></div></div>`,
    "acerca",
  );
}
