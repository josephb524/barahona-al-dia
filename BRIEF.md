# Barahona al Día — product brief

## Why it exists
Jose runs pepepimentel.blogspot.com, a memorial blog of 250 biographies of Barahona people
(2010–2023). Barahona news is scattered across national outlets and Facebook pages. This site
gathers only Barahona news in one calm place, merges duplicate coverage, and always links each
original source. The blog promotes it (Blogger "Feed" gadget pointing at `feed.xml`).

## Readers
Barahoneros in the province, in Santo Domingo, and in the diaspora (New York, Boston). Mostly
on phones, arriving from links shared in Facebook groups and WhatsApp. Many are 40+.

## Decisions (with Jose, December 2026)
- **News only**, Barahona province only. Not a Livio.com-style portal.
- **Summaries in our own words, every story**, including crime, accidents and deaths. The risk
  is handled by fact checks in code, not by a manual approval queue.
- **Never copy articles or photos.** Our headline plus 2–4 sentences, sources always listed and
  linked, "Leer la nota completa en …" sends readers to the outlet.
- **Photos (2026-12-04):** the outlet's own photo, shown from the outlet's server and credited,
  never stored on ours; never on crime or sensitive stories. The whole story card is one tap to
  the summary (Jose: people may not know to tap "Leer resumen").
- **Model:** the same Fireworks model as Jose's apps (DeepSeek V4.1 Flash, thinking off).
- **Hosting:** GitHub Pages under `josephb524`, like his `*-Privacy` sites. Free.
- **Contact for corrections and removals:** eltercerelias3@hotmail.com (already public on his
  app support pages).
- **Design:** Codex designs, Claude builds. Light theme only; "modern and professional".

## Sources (verified 2026-12-01, honest user agent `BarahonaAlDia/1.0`)
El Nuevo Diario, Noticias SIN, CDN, N Digital, elDinero (Barahona tag feeds); Diario Libre,
La Lupa del Sur, CDN/N Digital Región Enriquillo, El Nuevo Diario Región Sur (keyword filter);
Diario Digital Barahona (local; national stories dropped by triage). No feed: Listín Diario,
Acento, El Caribe, Hoy. Not used: Google News (surname noise; old non-commercial terms).

## Content rules
- Facts only from the sources; attribute claims; give both figures when outlets disagree.
- Presumption of innocence ("presunto", "acusado"); no guilt words the sources didn't use.
- Never name minors or victims of sexual crimes; sensitive stories carry no person names.
- A line on every summary: "Resumen elaborado con ayuda de inteligencia artificial a partir de
  las fuentes citadas."

## Money
Expect AdSense to reject a site made mostly of aggregated items; original pieces (the blog's
biographies, death notices, local events) are what would make it eligible later. Direct
sponsors from the diaspora (envíos, remesas, tax services) fit better, as on the blog.
