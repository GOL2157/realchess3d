// Two browser pages play each other through a stand-in for the Android Nearby plugin.
// It tests the game's side only, not Bluetooth / Wi-Fi or the Java plugin.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const www = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'www');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const rel = req.url.split('?')[0], file = path.join(www, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(www) || !fs.existsSync(file)) { res.writeHead(204); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, 'localhost', r));
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 640, height: 360 } });
await context.route(u => u.hostname === 'api.open-meteo.com', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"current":{"weather_code":0}}' })); // clear sky, no real network
const pages = {}, errors = [];
let hostName = null, guestName = null;
const emit = (who, event, data) => pages[who].evaluate(([e, d]) => window.__emit(e, d), [event, data]).catch(() => {}); // page may be closing
const other = w => (w === 'host' ? 'guest' : 'host');
await context.exposeBinding('__nearby', async ({ page }, method, arg) => {
  const me = page === pages.host ? 'host' : 'guest';
  if (method === 'ensurePermissions') return { granted: true };
  if (method === 'startHosting') hostName = arg.name;
  if (method === 'startDiscovery' && hostName) setTimeout(() => emit(me, 'found', { id: 'h', name: hostName }), 100);
  if (method === 'connectTo') { guestName = arg.name; setTimeout(() => emit('host', 'request', { id: 'g', name: guestName }), 100); }
  if (method === 'accept') for (const w of ['host', 'guest']) await emit(w, 'connected', { id: other(w) });
  if (method === 'reject') await emit('guest', 'failed', { message: 'Connection was not accepted' });
  if (method === 'send') await emit(other(me), 'data', { data: arg.data });
  return {};
});
await context.addInitScript(() => {
  try { localStorage.setItem('chess3d-quality', 'low'); } catch (_) {} // the test is about messages, not looks: the lightest drawing keeps the software renderer fast
  window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 1000);
  window.cancelAnimationFrame = clearTimeout;
  const listeners = {}, Nearby = { addListener: (e, f) => { listeners[e] = f; return Promise.resolve(); } };
  for (const m of ['ensurePermissions', 'startHosting', 'startDiscovery', 'stopDiscovery', 'connectTo', 'accept', 'reject', 'send', 'stopAll'])
    Nearby[m] = a => window.__nearby(m, a);
  window.__emit = (e, d) => { if (listeners[e]) listeners[e](d); };
  window.Capacitor = { isNativePlatform: () => true, Plugins: { Nearby } };
});

const open = async who => {
  const p = (pages[who] = await context.newPage());
  p.on('pageerror', e => errors.push(who + ': ' + e.message));
  p.on('console', m => m.type() === 'error' && errors.push(who + ': ' + m.text()));
  await p.goto(base);
  await p.waitForFunction(() => document.querySelector('.wrap.home #mk') && typeof document.getElementById('mk').onclick === 'function', null, { timeout: 300000 });
};
const click = (who, sel) => pages[who].evaluate(s => document.querySelector(s).click(), sel);
const results = [];
const check = async (name, who, fn, arg) => {
  const ok = await pages[who].waitForFunction(fn, arg, { timeout: 300000 }).then(() => true, () => false);
  results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
};
const text = id => `document.getElementById('${id}').textContent`;

await open('host'); await open('guest');
await click('host', '#v-multi .ch'); await click('host', '#mk');
await check('host waits in an open room', 'host', () => document.querySelector('.wrap.game'));
await click('guest', '#v-multi .ch'); await click('guest', '#tJoin');
await check('guest sees the room', 'guest', () => document.querySelector('#lobby .lr button'));
await click('guest', '#lobby .lr button');
await check('host is asked to accept', 'host', () => !document.getElementById('ask').hidden);
await click('host', '#aNo');
await check('declined guest is told and can search again', 'guest', `${text('net')}.includes('not accepted') && !!document.querySelector('#lobby .lr button')`);
await click('guest', '#lobby .lr button');
await check('host is asked again', 'host', () => !document.getElementById('ask').hidden);
await click('host', '#aOk');
await check('host is in the game', 'host', `${text('net')}.startsWith('Connected')`);
await check('guest is in the game', 'guest', `!!document.querySelector('.wrap.game') && ${text('net')}.startsWith('Connected')`);
await pages.host.evaluate(() => { document.getElementById('chati').value = 'hello there'; document.getElementById('chatf').requestSubmit(); });
await check('chat reaches the other phone', 'guest', `${text('chatl')}.includes('hello there')`);
await pages.guest.evaluate(() => window.__emit('disconnected', { id: 'host' }));
await check('a dropped connection is noticed', 'guest', `!!document.querySelector('.wrap.home') && ${text('net')}.includes('opponent disconnected')`);
results.push(errors.length === 0); console.log(`${errors.length ? 'FAIL' : 'PASS'}  no errors`);
if (errors.length) console.log([...new Set(errors)].slice(0, 10));
await browser.close(); server.close();
process.exit(results.every(Boolean) ? 0 : 1);
