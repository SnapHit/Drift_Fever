/* THE OFF SWITCH GIVES THE SOLO PARK (briefs/PARK-LIVE.md 7: "Rooms off,
   full, unreachable, or the device offline means the park plays exactly
   as today, with no error shown"). The shipped game in the park, with
   live asked for (?live=on), each way live can fail to happen; in each,
   nothing of live shows (no count, no horn or reactions, no tags, no
   callout), the guided step is there as ever, no page error, and the
   requests made to /live/ are counted:

   1  rooms shut (wrangler dev, ROOMS_OPEN unset): one health request, no join
   2  every room full (ROOMS_MAX 1, eleven Node players in it): health and
      a refused join, then nothing more for the visit's first minute
   3  unreachable (the probes' own static server, where /live/join is a 404,
      its health answered shut as the Worker would; and a server with no
      /live/ at all): solo
   4  the device offline as the park is entered: no request at all
   5  ?live=off, and no ?live= away from driftfever.com: no request at all
   Known answer: the same page with rooms open is live, with "1 in the park". */
import { startDev, sleep, checker } from './lib.js';
import { browser, runFor, SHIPPED } from './page.js';
import { bot } from './bots.js';
import { serveGame } from '../feel/serve.js';
import http from 'node:http';

const C = checker('off');
const env = await browser();
const VP = { width: 844, height: 390 };
/* the page, watched from before it loads: every request to /live/ counted, every error kept */
async function open(origin, query) {
  const context = await env.browser.newContext({ viewport: VP, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const reqs = [], errors = [];
  page.on('request', r => { const u = new URL(r.url()); if (u.pathname.startsWith('/live/')) reqs.push(u.pathname); });   // the room's paths, not the game's own src/live/ modules
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; window.cancelAnimationFrame = () => {}; });
  await page.goto(origin.replace(/\/$/, '') + '/?renderer=webgl2&' + query, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  await page.evaluate(() => { window.__clock = performance.now(); });
  return { page, context, reqs, errors, close: () => context.close() };
}
async function look(p) {
  return p.page.evaluate(() => {
    const L = window.__loop, vis = s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); };
    return { app: L.app.state, live: L.live.enabled ? L.live.state : 'disabled', count: vis('#plistL'), bar: vis('#livebar'), tags: document.querySelectorAll('.ltag').length, calls: (window.__calls || []).length, step: (document.querySelector('#parkT') || {}).textContent || '' };
  });
}
const solo = s => s.app === 'free' && !s.count && !s.bar && s.tags === 0 && /STEP|LEARN/.test(s.step);
const errs = p => p.errors.filter(e => !/Failed to load resource|WebSocket connection/.test(e));

try {
  console.log('\n1  rooms shut');
  let dev = await startDev(8841, {});
  try {
    const p = await open(dev.origin, SHIPPED + '&live=on');
    await runFor(p.page, 5000);
    const s = await look(p);
    C.check('1 rooms shut: solo, nothing of live shown, the guided step there', s.live === 'solo' && solo(s), s);
    C.check('1 one health request, no join', p.reqs.filter(r => r === '/live/health').length === 1 && !p.reqs.includes('/live/join'), p.reqs);
    C.check('1 no page error', errs(p).length === 0, errs(p));
    await p.close();
  } finally { await dev.stop(); }

  console.log('\n2  every room full');
  dev = await startDev(8842, { ROOMS_OPEN: 'true', ROOMS_MAX: '1' });
  const fill = [];
  try {
    for (let i = 0; i < 11; i++) { const b = bot(dev.origin, { name: 'Full ' + (i + 10), at: { x: 500 + i * 10, z: 500 } }).start(); fill.push(b); }
    await sleep(3000);
    const p = await open(dev.origin, SHIPPED + '&live=on');
    const reqs = p.reqs;
    await runFor(p.page, 5000);
    const s = await look(p);
    C.check('2 full: solo, nothing of live shown', s.live === 'solo' && solo(s), s);
    C.check('2 full: no page error but the refused join the console reports', errs(p).length === 0, errs(p));
    const before = reqs.length;
    await runFor(p.page, 20000);
    C.check('2 full: not asked again within the next 20 s', reqs.length === before, reqs);
    await p.close();
    console.log('   known answer: rooms open with space');
    for (const b of fill) b.stop();
    await sleep(500);
    const q = await open(dev.origin, SHIPPED + '&live=on');
    await runFor(q.page, 4000);
    const k = await look(q);
    C.check('known answer: rooms open, live, "1 in the park" shown', k.live === 'live' && k.count, k);
    C.check('known answer: and its label reads 1 in the park', await q.page.evaluate(() => document.querySelector('#plistL').textContent) === '1 in the park');
    await q.close();
  } finally { for (const b of fill) b.stop(); await dev.stop(); }

  console.log('\n3  unreachable');
  const st = await serveGame();
  try {
    const p = await open(st.url, SHIPPED + '&live=on');
    await runFor(p.page, 4000);
    const s = await look(p);
    C.check('3 the static server (health answered shut, no join): solo', s.live === 'solo' && solo(s), s);
    C.check('3 no page error', errs(p).length === 0, errs(p));
    await p.close();
    /* a server with no /live/ at all: the health request fails */
    const bare = http.createServer((req, res) => { if (req.url.startsWith('/live/')) { req.socket.destroy(); return; } st.server.emit('request', req, res); });
    await new Promise(r => bare.listen(0, '127.0.0.1', r));
    const q = await open('http://127.0.0.1:' + bare.address().port, SHIPPED + '&live=on');
    await runFor(q.page, 4000);
    const s2 = await look(q);
    C.check('3 a server that drops /live/ requests: solo, nothing shown', s2.live === 'solo' && solo(s2), s2);
    C.check('3 no page error but the dropped request the console reports', errs(q).length === 0, errs(q));
    await q.close(); bare.close();

    console.log('\n4  offline');
    const o4 = await open(st.url, SHIPPED.replace('start=park', 'start=title') + '&live=on');
    await o4.context.setOffline(true);
    await o4.page.evaluate(() => { window.__loop.startFree({ loan: true }); });
    await runFor(o4.page, 3000);
    const s4 = await look(o4);
    C.check('4 offline as the park is entered: solo, no request to /live/', s4.live === 'solo' && solo(s4) && o4.reqs.length === 0, { s4, reqs: o4.reqs });
    await o4.close();

    console.log('\n5  off by the address, and away from driftfever.com');
    for (const q of ['live=off', '']) {
      const pp = await open(st.url, SHIPPED + (q ? '&' + q : ''));
      const rr = pp.reqs;
      await runFor(pp.page, 2500);
      const s5 = await look(pp);
      C.check('5 ' + (q || 'no ?live=') + ': live not even made, no request', s5.live === 'disabled' && rr.length === 0 && solo(s5), { s5, rr });
      await pp.close();
    }
  } finally { st.server.close(); }
} finally { await env.browser.close(); }
process.exit(C.done() ? 0 : 1);
