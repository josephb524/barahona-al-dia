**Phone: 7/10. Desktop: 8/10. Fix items 1–5 before “Start publishing.”**

The build is visually faithful to round 3. The light theme survives dark mode, and the typography, palette and desktop grid remain intact. The defects are concentrated in navigation and the conversion from expandable mockup rows to production links.

All CSS below applies to `build/site.css`.

1. **The selected category disappears off-screen on phones.**

   **Where:** `categoria-salud.html`, screenshot **#10**. The page says “Salud,” but the navigation shows only Todas, Sucesos, Política and Gobierno y obras. Screenshot **#2** also shows the selected Gobierno y obras label fading at the edge.

   **Why it matters:** Readers arriving through a shared link cannot see their position in the category navigation. Unlike the approved in-place filters, a new static page starts with the strip scrolled back to the beginning.

   **Exact fix:** Keep the static links. Move `category-wrap wrap` onto an outer element so the edge fade stays stationary when the navigation scrolls:

   ```html
   <div class="category-shell">
     <div class="category-wrap wrap">
       <nav class="categories" aria-label="Categorías">
         <!-- Existing category links -->
       </nav>
     </div>
   </div>
   ```

   Add this inline script at the end of the production pages. It reveals the selected link without scrolling the document vertically; navigation still works without JavaScript.

   ```html
   <script>
   document.querySelectorAll(".categories").forEach(function (nav) {
     var current = nav.querySelector('[aria-current="page"]');
     if (!current || nav.scrollWidth <= nav.clientWidth) return;

     var bounds = nav.getBoundingClientRect();
     var item = current.getBoundingClientRect();

     if (item.left < bounds.left || item.right > bounds.right - 24) {
       nav.scrollLeft += item.left - bounds.left - 16;
     }
   });
   </script>
   ```

2. **“Leer en Diario Digital Barahona” is a dead action.**

   **Where:** Original-headline rows in `index.html` and `categoria-salud.html`; screenshots **#7–#10**. The HTML confirms that the instruction is plain text inside `.external-note`.

   **Why it matters:** A reader can reasonably tap the explicit reading instruction and get no response. Having working links on the headline and source chip does not repair that particular target.

   **Exact fix:** Wrap the existing “Leer en…” text in an anchor using the same article URL as the headline:

   ```html
   <p class="external-note">
     <span class="small-tag">Titular original</span>
     <a href="SAME_ARTICLE_URL" rel="noopener">
       Leer en Diario Digital Barahona
     </a>
   </p>
   ```

   ```css
   .external-note {
     flex-wrap: wrap;
     gap: 4px 8px;
   }

   .external-note .small-tag {
     flex: none;
   }

   .external-note > a {
     display: inline-flex;
     align-items: center;
     min-height: 44px;
     color: var(--brand);
     text-decoration: underline;
   }
   ```

3. **The “+” promises an expansion that no longer happens.**

   **Where:** Summarized rows on the home and category pages, screenshots **#7–#10**; also the related row in the Plaza story HTML.

   **Why it matters:** In the approved mockup, the plus belonged to an expandable `<details>` control. In production, the same visual cue opens another page. That is a behavior mismatch, particularly for readers expecting to expand and continue scanning the feed.

   **Exact fix:** Keep the link and “Leer resumen” text. Replace its icon:

   ```html
   <b aria-hidden="true">→</b>
   ```

   The existing `.disclosure b` styling can remain.

4. **Story-category badges became links without becoming adequate touch targets.**

   **Where:** `.article-meta a.category-label` in both story pages; screenshots **#1–#3**.

   **Why it matters:** The clickable box is approximately 21 CSS pixels high. The colored background is a pseudo-element, not a properly sized control. This is substantially less forgiving than the neighboring source buttons for readers with less precise touch input.

   **Exact fix:** Expand the clickable area without making the article header taller. Also give the newly interactive badge a visible link cue:

   ```css
   .article-meta a.category-label {
     text-decoration: underline;
     text-underline-offset: 3px;
   }

   .article-meta a.category-label::after {
     content: "";
     position: absolute;
     inset: -12px -5px;
   }
   ```

   The existing `position: relative` supplies the positioning context. The expanded target fits within the current surrounding spacing.

5. **The related story loses its publication date.**

   **Where:** `noticias/story-plaza-del-cafe.html`, under “Más de Gobierno y obras.” This is below the crops in screenshots **#1–#2**, confirmed in the supplied HTML.

   **Why it matters:** The related row displays only `22:57`, without a day heading to explain which date it belongs to. Readers reopening an older shared article can mistake related coverage for current news. The approved story mockup included a date in this position.

   **Exact fix:** Render the local publication date alongside the time in related rows. For the supplied row:

   ```html
   <time datetime="2026-12-04T02:57:13.000Z">
     3 de diciembre de 2026 · 22:57
   </time>
   ```

   Preserve the machine-readable timestamp. Apply this date formatting specifically to related rows, where the feed’s day-group context is absent.

6. **The About page skips a heading level.**

   **Where:** `acerca.html`, screenshot **#5**; confirmed in the HTML. Its four subsection headings are `<h3>` immediately beneath an `<h1>`, with no intervening `<h2>`.

   **Why it matters:** Readers navigating by headings receive a misleading document hierarchy.

   **Exact fix:** Change the four `.about-grid` subsection headings from `<h3>` to `<h2>`. Replace the existing `.about-grid h3` rule with:

   ```css
   .about-grid h2 {
     font-size: 19px;
     font-weight: 700;
     letter-spacing: -.02em;
     margin-bottom: 8px;
   }
   ```

   This preserves their current appearance.

7. **Short pages leave a large white area after the footer.**

   **Where:** Monthly archive, screenshot **#6**, and 404, screenshot **#4**.

   **Why it matters:** On the archive screen, the footer ends around 562 CSS pixels into an 844-pixel viewport. The remaining blank area makes the page look unfinished. This is especially conspicuous because the colored footer visually announces the end of the page.

   **Exact fix:** Let the main region fill unused viewport height:

   ```css
   body {
     min-height: 100vh;
     min-height: 100svh;
     display: flex;
     flex-direction: column;
   }

   body > main {
     flex: 1 0 auto;
   }

   body > .footer {
     flex-shrink: 0;
   }
   ```

   Keep the footer in normal document flow.

8. **The utility navigation has no current-page indication.**

   **Where:** Acerca, screenshot **#5**, and the monthly archive, screenshot **#6**.

   **Why it matters:** Category pages have an explicit selected state, but these destinations do not. The shared navigation loses consistency precisely where readers leave the news feed.

   **Exact fix:** On Acerca, add `aria-current="page"` to the utility link labeled “Acerca.” On the archive index, add it to “Archivo mensual.”

   ```css
   .utility a[aria-current="page"] {
     text-decoration: underline;
     text-decoration-thickness: 2px;
     text-underline-offset: 5px;
   }
   ```

**Launch decision:** Fix the hidden category state, dead reading instruction, misleading plus, small badge target and missing related-story date first. Then **Start publishing**. Items 6–8 are finishing work and need not hold the release.