# Barahona al Día — working notes for agents

Barahona-only news site (Barahona province, Dominican Republic). Every 30 minutes a GitHub
Actions job reads Dominican outlets' RSS feeds, keeps Barahona stories, merges coverage of the
same event, writes a short Spanish summary with Fireworks, checks every fact in code, and
deploys a static site to GitHub Pages: https://josephb524.github.io/barahona-al-dia/
Product decisions and the reasons behind them: `BRIEF.md`.

## Commands
- `npm test` — vitest (tests sit next to the code as `*.test.ts`)
- `npm run typecheck` — `tsc --noEmit`, the only static check
- `npx tsx src/update.ts --data=scratch/data --out=scratch/site` — a full local run into the
  gitignored `scratch/` folder. **After launch, never run the pipeline locally against `data/`:**
  only the bot writes there.
- `npx tsx src/update.ts --render-only --out=scratch/site` — re-render without fetching
- `npx tsx src/update.ts --no-llm …` — the headline-only fallback path
- `node tools/shoot.cjs OUT W H SCALE [--full] [--dark] [--suffix=x] page.html…` — screenshots
  (Playwright from `~/.claude/skills/vibe-aso/renderer/`, nothing to install)
- `npm ci` needs `legacy-peer-deps` (in `.npmrc`): npm 10.9 crashes on vitest's peer set without it.

## Status (2026-12-04)
Live at https://josephb524.github.io/barahona-al-dia/ (repo `josephb524/barahona-al-dia`, Pages
source "GitHub Actions", `PUBLISH_LIVE=true`, secret `FIREWORKS_API_KEY` set by Jose). From
GitHub's runners 10 of 11 feeds work: **Noticias SIN returns HTTP 403 to GitHub's IPs** (it
works from a home connection). It stays in `sources.json` and recovers by itself if they lift
the block; a single failing feed is only logged, never alerted.

## Layout
- `sources.json` — feeds, each `tag` (all items are Barahona), `filter` (keyword prefilter
  first) or `local` (the LLM keeps local stories, drops national ones)
- `src/feeds.ts` fetch + parse RSS/Atom · `src/relevance.ts` place list, prefilter, sensitive flag
- `src/triage.ts` one batched LLM call: relevant / category / same story; merge guard
- `src/summarize.ts` our headline + 2–4 sentences, one retry with the violations listed
- `src/guards.ts` **the fact checks** (below) · `src/store.ts` data files and schemas
- `src/render.ts` view models + files; `src/templates.ts` the HTML/CSS (from the Codex design)
- `src/llm/fireworks.ts` fetch client, same model and settings as Jose's production apps
- `design/codex-review/round-N/` every Codex design round: brief, prompt, output, screens

## Rules that are load-bearing
1. **The repo is public.** Article text from feeds is used in memory only. `data/` stores
   titles, links, outlets, dates and our own text, nothing else. Never commit outlet article
   text (test fixtures are synthetic for the same reason).
2. **One writer per file.** The bot alone writes `data/stories-YYYY-MM.json` and
   `data/state.json`. People write code and `data/overrides.json` only. So `git pull --rebase`
   before every push, and every push is conflict-free. If stored data fails validation the run
   aborts before saving or deploying.
3. **Summaries are checked in code, not trusted** (`checkFacts`, pure, tested):
   - name: capitalized spans must appear in a source (one leading common word may drop), or be an
     in-order subsequence of one name in one source, or match an alias (PN ↔ Policía Nacional).
     A single capitalized word that opens a sentence is grammar, unless it is a common given
     name or a place.
   - number: compared by value (1,500 / 1.500 / mil / millones), money keeps its currency,
     dates as (day, month), times across 12/24 h. Years are not exempt.
   - quote must be verbatim · guilt words need the same root in a source · copy: 12+
     consecutive prose words (names count as one word) fail · sensitive: no person names.
   A failure gets one retry; then the story is `guard_failed` and shows headline + links only.
4. **Sensitive stories** (sexual crimes; minors plus harm/crime): our text has no person names,
   source titles are stored empty, and the fallback row is generic
   ("Sucesos en Canoa: nota de N Digital"). Sucesos headlines and `og:description` never carry
   person names: those travel alone in WhatsApp/Facebook previews.
5. **Model:** `accounts/fireworks/models/deepseek-v4p1-flash` with `thinking: {type:'disabled'}`
   (Jose's choice: the model his Interlinear Bible and Hearken apps use; not Kimi). Never send
   `thinking` together with `reasoning_effort`. About $0.006 per run with news; `DAILY_CAP_USD`
   (default 1) is a runaway guard.
6. Story URLs (`noticias/<slug>.html`) are assigned once and never change, because links get shared.
7. Links are relative everywhere; absolute only in `feed.xml`, `sitemap.xml`, `og:` and
   canonical. `404.html` uses the full base path. Dates are America/Santo_Domingo.

## Photos and the whole-card link (added 2026-12-04, Jose's request)
- Rows are one big link: the headline's `::after` is stretched over the card (`.stretched`), so a
  tap anywhere opens the summary page; source chips and "Leer en …" sit above it (z-index 1).
- Photos are the **outlet's own image, hot-linked from the outlet's server, never copied**, always
  credited "Foto: <outlet>" (Jose chose this over copying after the copyright trade-off).
  `pickImage` (feeds.ts): media:content → enclosure → media:thumbnail → first real `<img>`
  (largest srcset). Blogger URLs are resized by token (`s1200` for the lead/story page, `s400`
  for thumbnails). `referrerpolicy="no-referrer"`, lazy loading, removed on error.
- **Never shown on Sucesos or sensitive stories** (detainees, victims, minors), and never for an
  outlet listed in `overrides.json → noImageOutlets` (use it if an outlet objects).
- Share previews (`og:image`) always use our own `og.png`, never an outlet photo.

## Corrections and removals (`data/overrides.json`, people only)
```json
{ "remove": [{ "id": "2026-12-04-84b8b7d2", "reason": "pedido de la familia" }],
  "correct": [{ "id": "…", "headline": "…", "summary": "…" }],
  "block": ["https://outlet.example/article-url"],
  "noImageOutlets": ["Diario Libre"] }
```
A removed story keeps its URL as a calm "Nota retirada" page with `noindex`. Removed text
stays in git history; erasing it needs a force-push, which the machine's guardrails block for
agents: tell Jose. Contact shown on the site: eltercerelias3@hotmail.com.

## Publishing and safety
- Ask Jose before any `git push`, any change to repo settings/secrets/variables, and any paid
  API call beyond a normal local test run.
- Run `git push` and `git pull --rebase` with the sandbox off (keychain auth hangs inside it:
  `github-outside-sandbox` skill). `gh` commands work inside it.
- The Fireworks key lives only in the repo secret `FIREWORKS_API_KEY` (Jose sets it himself).
  Never print, copy or commit it. Local runs read it from the environment.
- Deploys are gated on the repo variable `PUBLISH_LIVE=true`.
- Health alerts: the workflow opens a `pipeline-health` issue after 3 bad runs in a row
  (feeds down or LLM down), comments at most every 6 h, and closes it on recovery.

## Design workflow (Jose's standard)
Codex designs, Claude codes. Codex runs from the ChatGPT app bundle:
`CX=$(find /Applications -maxdepth 6 -type f -name codex -path "*codex-cli*" | head -1)`, then
`"$CX" exec -m gpt-6-astra -c model_reasoning_effort='"xhigh"' -s workspace-write -C <round dir>
--skip-git-repo-check --color never [-i img …] -o <round>/codex-final.txt - < PROMPT.txt`.
Reviews use `-s read-only`. The prompt always goes on stdin. Defects Codex names are binding;
its taste is one input; Jose decides. Jose's devices are in dark mode and he found the dark
round-1 designs too dark: the site is **light theme only**.
