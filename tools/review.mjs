// Screenshot each prototype's first frame at desktop and phone size into site/review/,
// then lay them out as one contact sheet. Needs ./serve running.
// Usage: tools/slot node tools/review.mjs <slug>...
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const common = execFileSync('git', ['-C', here, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
const { chromium } = await import(pathToFileURL(path.join(path.dirname(common), 'tmp/tooling/node_modules/playwright/index.mjs')).href);

const slugs = process.argv.slice(2);
const base = `http://127.0.0.1:${process.env.PORT ?? 8737}/`;
const out = path.resolve(here, '..', 'site', 'review');
fs.mkdirSync(out, { recursive: true });
const sizes = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const browser = await chromium.launch();
try {
  for (const slug of slugs) {
    for (const [name, size] of Object.entries(sizes)) {
      const context = await browser.newContext(size);
      const page = await context.newPage();
      await page.goto(`${base}p/${slug}/`, { waitUntil: 'load' });
      await page.waitForTimeout(7000);
      await page.screenshot({ path: path.join(out, `${slug}-${name}.jpg`), type: 'jpeg', quality: 82 });
      await context.close();
    }
  }
  const rows = slugs.map((s) => `<h2>${s}</h2><div><img src="${s}-desktop.jpg" width="960"><img src="${s}-phone.jpg" width="277"></div>`).join('');
  fs.writeFileSync(path.join(out, 'sheet.html'), `<!doctype html><meta charset="utf-8"><style>body{margin:24px;background:#222;color:#fff;font:600 20px system-ui}h2{margin:20px 0 8px;font-size:20px}div{display:flex;gap:16px;align-items:start}img{display:block}</style>${rows}`);
  const context = await browser.newContext({ viewport: { width: 1301, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${base}review/sheet.html`, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(out, 'contact-sheet.jpg'), type: 'jpeg', quality: 80, fullPage: true });
  fs.unlinkSync(path.join(out, 'sheet.html'));
} finally {
  await browser.close();
}
console.log(`${slugs.length} prototypes written to ${out}`);
