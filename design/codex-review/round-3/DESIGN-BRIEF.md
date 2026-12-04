# Barahona al Día — design brief

## What it is
A Spanish-language website with news about **Barahona province, Dominican Republic**, and
nothing else. Every 30 minutes it collects Barahona stories from Dominican news outlets,
merges coverage of the same event from several outlets into one story, writes a short
neutral summary in its own words (with AI help), and **always lists and links the
original sources**. It is a static site on GitHub Pages.

## Who reads it
People from Barahona, both in the province and away from it: Santo Domingo, New York,
Boston. Most arrive **on a phone, from a link shared in a Facebook group or on WhatsApp**.
Many are over 40. Some use low-end Android phones on slow data. They want to know what
happened back home, quickly, and to trust where it came from.

## Why it is different
Barahona coverage is scattered across national sites, buried among national news. This
puts all of it in one calm place, merges duplicates (one story, several sources), and keeps
every source one tap away.

## Pages and what each must contain
1. **Home**
   - Masthead: the name and a short tagline (for example "Noticias de Barahona, con sus fuentes").
   - Latest stories grouped by day: **Hoy**, **Ayer**, then dates.
   - Each row shows the category, our headline, a one- or two-line teaser, the sources
     (count plus outlet names, for example "2 fuentes · N Digital, Diario Libre") and the time.
   - Category chips: Sucesos, Política, Gobierno y obras, Economía, Deportes, Educación,
     Salud, Cultura, Comunidad.
   - Links to the monthly archive and to "Acerca".
2. **Story page**
   - Category and date, our headline, and the summary (2–4 sentences).
   - **Fuentes**: each source shows the outlet name and the outlet's original headline,
     and links to the article.
   - A primary button: "Leer la nota completa en {outlet}".
   - A small line: "Resumen elaborado con ayuda de inteligencia artificial a partir de las
     fuentes citadas."
   - "¿Ves un error? Escríbenos" (email link).
   - Related stories from the same category.
   - Share links for WhatsApp and Facebook (plain links, no widgets).
3. **Acerca**: what the site is, how it works, the list of outlets, how to ask for a
   correction or removal (email), and the AI disclosure.

## Edge cases that must be designed (all are in sample-stories.json)
- **Headline-only row**: no summary was written. The row shows the outlet's own headline
  and links straight to the outlet; there is no story page.
- **Generic sensitive row**: a story involving a minor or a sexual crime that could not be
  summarized safely. It shows only a generic line ("Sucesos en Vicente Noble: nota de N
  Digital") and links to the outlet.
- A story with **one source** and one with **six**.
- A **long headline** of about 150 characters, in ALL CAPS as the outlet wrote it.
- An **empty day**.
- A **"retirada" page**: a story removed at a family's or an outlet's request. It should
  be calm and respectful.
- A **404 page**.

## Facts not up for review
- The name **Barahona al Día**. All interface copy is in Spanish.
- Sources are visible on every story and every row.
- **No news photos, ever**: we never copy outlets' photos. The design stands on
  typography, layout and colour. A small brand mark and our own share image are fine.
- Self-contained static HTML with inline CSS, plus at most a few lines of inline JS (for
  relative times or filters). No external scripts, analytics, CDN fonts, icon fonts or
  remote images. **System font stacks only**, for example `ui-serif, Georgia, serif` and
  `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- **Light theme only.** Do not switch to a dark theme from the device setting: the owner
  uses dark mode on his devices and found the dark versions too dark. Add
  `<meta name="color-scheme" content="light">`. WCAG AA contrast, tap targets of 44 px or
  more, body text of 17 px or more on phones, comfortable for older readers.
- Works from 360 px wide up to 1280 px desktop. Fast on slow 3G, with small CSS.

## Avoid
A tabloid look (screaming red and black, alarm styling); ad clutter; portal-style link dumps
with hundreds of links; the generic "AI startup" look; stock-photo vibes.

## Tone and identity
Local, warm, calm and trustworthy: a community bulletin you would forward to your mother.
Barahona is known as "La Perla del Sur": Caribbean coast and the malecón; larimar, the
blue stone found only in Barahona; coffee mountains around Polo; the Sierra de Bahoruco;
the sugar-mill heritage of the Ingenio Barahona. Use these as inspiration, not decoration
or kitsch.
