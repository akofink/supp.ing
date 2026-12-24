// Screenshot one page at desktop and phone size and report errors and outside requests.
// Usage: tools/slot node tools/shoot.mjs <page-path-under-site> <out-dir> [--scenario file.mjs] [--reduced] [--wait ms]
//   e.g. tools/slot node tools/shoot.mjs p/my-idea/ tmp/shots --scenario tmp/scenario.mjs
// A scenario module may export async mid(page, {name}) and async end(page, {name}).
// name is "desktop" or "phone". The phone context has touch (use page.tap).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

// Playwright lives in the main checkout's ignored tmp/tooling, shared by all worktrees.
const here = path.dirname(fileURLToPath(import.meta.url));
const common = execFileSync('git', ['-C', here, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
const { chromium } = await import(pathToFileURL(path.join(path.dirname(common), 'tmp/tooling/node_modules/playwright/index.mjs')).href);

const args = process.argv.slice(2);
const opt = (flag) => { const i = args.indexOf(flag); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const scenarioPath = opt('--scenario');
const wait = Number(opt('--wait') ?? 1500);
const reduced = args.includes('--reduced') && args.splice(args.indexOf('--reduced'), 1).length > 0;
const [pagePath, outDir] = args;
if (pagePath === undefined || !outDir) { console.error('usage: shoot.mjs <path> <out-dir>'); process.exit(2); }

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', process.env.SHOOT_ROOT ?? 'site');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/`;
const scenario = scenarioPath ? await import(pathToFileURL(path.resolve(scenarioPath))) : {};
fs.mkdirSync(outDir, { recursive: true });

const sizes = {
  desktop: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const browser = await chromium.launch();
const problems = [];
try {
  for (const [name, size] of Object.entries(sizes)) {
    const context = await browser.newContext({ ...size, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    // Headless software GL warns about its own readbacks on any WebGL canvas.
    page.on('console', (m) => { if (m.text().includes('GPU stall due to ReadPixels')) return; if (m.type() === 'error' || m.type() === 'warning') problems.push(`${name} console ${m.type()}: ${m.text()}`); });
    page.on('pageerror', (e) => problems.push(`${name} pageerror: ${e.message}`));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${name} ${r.status()}: ${r.url()}`); });
    page.on('request', (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:') && !u.startsWith('blob:')) problems.push(`${name} OUTSIDE REQUEST: ${u}`); });
    const shot = (state) => page.screenshot({ path: path.join(outDir, `${reduced ? 'reduced-' : ''}${name}-${state}.png`) });
    await page.goto(new URL(pagePath, base).href, { waitUntil: 'load' });
    await page.waitForTimeout(wait);
    await shot('first');
    for (const state of ['mid', 'end']) {
      if (!scenario[state]) continue;
      await scenario[state](page, { name });
      await page.waitForTimeout(wait);
      await shot(state);
    }
    // Links made by scripts too: any that leaves the site opens in a new tab and says so.
    const sameTab = await page.$$eval('a[href]', (as) => as.filter((a) => /^https?:$/.test(a.protocol) && a.hostname !== location.hostname && !/^(www\.)?supp\.ing$/.test(a.hostname)
      && (a.target !== '_blank' || !a.relList.contains('noopener') || !a.textContent.includes('(opens in a new tab)'))).map((a) => a.href));
    for (const href of sameTab) problems.push(`${name} LINK OUT without new tab or its note: ${href}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) problems.push(`${name}: page is ${overflow}px wider than the viewport`);
    await context.close();
  }
} finally {
  await browser.close();
  server.close();
}
console.log(JSON.stringify({ out: outDir, problems }, null, 2));
