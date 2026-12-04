// Screenshot local HTML pages with the Playwright copy that ships with the vibe-aso renderer
// (same tool as Conquian/tools/shoot.js, plus --full and --dark).
// Usage: node tools/shoot.cjs OUT_DIR WIDTH HEIGHT SCALE [--full] [--dark] [--suffix=x] file1.html file2.html ...
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join(process.env.HOME, '.claude/skills/vibe-aso/renderer/node_modules/playwright'));
(async () => {
  const argv = process.argv.slice(2);
  const flags = argv.filter((a) => a.startsWith('--'));
  const [out, w, h, scale, ...files] = argv.filter((a) => !a.startsWith('--'));
  const full = flags.includes('--full');
  const dark = flags.includes('--dark');
  const suffix = (flags.find((f) => f.startsWith('--suffix=')) || '').split('=')[1] || '';
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +scale, colorScheme: dark ? 'dark' : 'light' });
  const errors = [];
  for (const f of files) {
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${path.basename(f)}: ${m.text()}`); });
    page.on('pageerror', (e) => errors.push(`${path.basename(f)}: ${e.message}`));
    const target = /^https?:/.test(f) ? f : 'file://' + path.resolve(f);
    await page.goto(target, { waitUntil: 'networkidle', timeout: 45000 }).catch((e) => console.log('goto', f, e.message.slice(0, 80)));
    await page.evaluate(() => document.fonts && document.fonts.ready).catch(() => {});
    if (full) {
      // Scroll through the page so lazy-loaded images load before a full-page shot.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.8)) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
        }
        window.scrollTo(0, 0);
      }).catch(() => {});
      await page.waitForLoadState('networkidle').catch(() => {});
    }
    await page.waitForTimeout(300);
    const name = path.basename(f).replace(/\.html$/, '') + (suffix ? `-${suffix}` : '') + '.png';
    await page.screenshot({ path: path.join(out, name), fullPage: full });
    console.log('shot', name);
    await page.close();
  }
  await browser.close();
  if (errors.length) console.log('CONSOLE ERRORS:\n' + errors.join('\n'));
})().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
