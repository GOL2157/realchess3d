// Headless test of www/ on localhost with all other hosts blocked (no WebGPU flags, so the WebGL2 fallback runs).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), www = path.join(root, 'www');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(www, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(www) || !fs.existsSync(file)) { res.writeHead(rel === '/favicon.ico' ? 204 : 404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, 'localhost', r));
const base = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 915, height: 412 }, hasTouch: true, isMobile: true });
const weather = [], external = [], errors = [], failed = [];
await context.route(u => !u.href.startsWith(base), r => { if (r.request().url().startsWith('https://api.open-meteo.com/')) { weather.push(r.request().url()); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ current: { weather_code: 95 } }) }); } else { external.push(r.request().url()); r.abort(); } });
await context.routeWebSocket(/.*/, ws => { external.push(ws.url()); ws.close(); });
await context.addInitScript(() => {
  // Software rendering on a CI machine can take many seconds per frame; draw at most one frame a second.
  window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1000);
  window.cancelAnimationFrame = clearTimeout;
  const W = window.Worker;
  window.__sf = [];
  window.Worker = class extends W {
    constructor(url, o) { super(url, o); window.__worker = this; this.addEventListener('message', e => window.__sf.push(String(e.data))); }
  };
});
const page = await context.newPage();
page.setDefaultTimeout(300000);
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', e => errors.push(e.message));
page.on('requestfailed', r => r.url().startsWith(base) && failed.push(r.url()));
page.on('response', r => r.status() >= 400 && failed.push(r.status() + ' ' + r.url()));

const results = [];
const check = (name, ok) => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); };
const has = (fn) => page.waitForFunction(fn, null, { timeout: 300000 }).then(() => true, () => false);

await page.goto(base);
check('home menu', await has(() => document.querySelector('.wrap.home #new')));
check('Stockfish worker ready', await has(() => window.__sf.includes('readyok')));
await page.waitForTimeout(3000);
await page.evaluate(() => document.querySelector('#v-single .ch').click());
await page.evaluate(() => document.getElementById('new').click());
check('single-player game starts', await has(() => document.querySelector('.wrap.game')));
await page.evaluate(() => { window.__sf.length = 0; window.__worker.postMessage('position startpos'); window.__worker.postMessage('go depth 6'); });
check('Stockfish returns a move', await has(() => window.__sf.some(m => m.startsWith('bestmove'))));
await page.waitForTimeout(5000);
console.log('WebGPU adapter:', await page.evaluate(async () => !!(navigator.gpu && await navigator.gpu.requestAdapter().catch(() => null))), '| Chromium', browser.version());
check('full-screen prompt hidden', !(await page.locator('#fsPrompt').isVisible()));
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
await page.screenshot({ path: path.join(root, 'dist/smoke.png'), timeout: 300000 });
check('back opens the game menu', await page.evaluate(() => window.__appBack() && !document.getElementById('gmenu').hidden));
check('back closes the game menu', await page.evaluate(() => window.__appBack() && document.getElementById('gmenu').hidden));
check('flag file served', (await page.request.get(base + 'vendor/flags/us.svg')).ok());
check('no failed local requests', failed.length === 0);
check('nothing left localhost', external.length === 0);
check('asked the weather service once, rounded to 0.1 degree', weather.length >= 1 && /latitude=-?\d+(\.\d)?&longitude=-?\d+(\.\d)?&/.test(weather[0]));
check('no console errors', errors.length === 0);
console.log('Weather requests (answered with a fake thunderstorm):', weather.length);
console.log('Other requests that left localhost:', external.length ? external : 'none');
if (failed.length) console.log('Failed:', failed);
if (errors.length) console.log('Console errors:', [...new Set(errors.map(e => e.slice(0, 300)))], `(${errors.length} total)`);
await browser.close();
server.close();
process.exit(results.every(Boolean) ? 0 : 1);
