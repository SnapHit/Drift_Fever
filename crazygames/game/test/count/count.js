/* THE ANONYMOUS COUNTS (22 December 2026; src/count/, worker/index.js).
   A  the rules, in Node: which visit is which, and what a message may say
   B  the real Worker under wrangler dev: a good message adds up; a made up
      event, device or language, a long message, another site's page and a
      GET add nothing; the page and its numbers; STATS_KEY shuts it
   C  the game itself against that Worker: a first visit, a reload the same
      day, a visit the next day, a run and a star; what is sent holds
      nothing but the list's own words, no cookie is set, and a tester's
      device, an automated one and any other host send nothing (the known
      answers: without __countTest this very page counts nothing)

   node game/test/count/count.js     (from crazygames/) */
import { startDev, checker, sleep } from '../live/lib.js';
import { chromium } from 'playwright';
import fs from 'node:fs';
import { visitKind, daysBetween } from '../../src/count/count.js';
import { parseCount, EVENTS, COUNT } from '../../src/count/events.js';

const C = checker('count');
console.log('\nA  the rules');
C.check('A nothing remembered is new', visitKind(null, '2026-12-22', false) === 'visit.new');
C.check('A a save from before the counting is not new', visitKind(null, '2026-12-22', true) === 'visit.later');
C.check('A again the same day', visitKind({ first: '2026-12-22', last: '2026-12-22' }, '2026-12-22') === 'visit.same');
C.check('A the next day, over a year end', visitKind({ first: '2026-12-31', last: '2026-12-31' }, '2027-01-01') === 'visit.d1');
C.check('A day 7 is the week, day 8 is later', visitKind({ first: '2026-12-01', last: '2026-12-02' }, '2026-12-08') === 'visit.week' && visitKind({ first: '2026-12-01', last: '2026-12-02' }, '2026-12-09') === 'visit.later');
C.check('A a clock put back is later, never a crash', visitKind({ first: '2026-12-22', last: '2026-12-22' }, '2026-12-01') === 'visit.later' && daysBetween('2026-12-22', '2026-12-01') === -21);
C.check('A every event parses', EVENTS.every(e => parseCount('phone|en|' + e)));
C.check('A refused: unknown event, device, language, extra part, too many, empty', ['phone|en|visit.nw', 'tv|en|visit.new', 'phone|fr|visit.new', 'phone|en|visit.new|me', 'phone|en|' + Array(COUNT.EVENTS_MAX + 1).fill('stay.1').join(','), 'phone|en|', '', null].every(x => parseCount(x) === null));

const nums = async (d, key) => { const r = await fetch(d.origin + '/live/stats?json=1' + (key ? '&key=' + key : '')); if (!r.ok) return null; const o = await r.json(), s = {}; for (const x of o.rows) s[x.e] = (s[x.e] || 0) + x.n; s.rows = o.rows; return s; };
const diff = (a, b) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (k !== 'rows' && (b[k] || 0) !== (a[k] || 0)) o[k] = (b[k] || 0) - (a[k] || 0); return o; };
const same = (o, want) => JSON.stringify(Object.entries(o).sort()) === JSON.stringify(Object.entries(want).sort());

const d = await startDev(8841, {});
let browser = null;
try {
  console.log('\nB  the Worker');
  const post = (body, origin, method) => fetch(d.origin + COUNT.PATH, { method: method || 'POST', body: method === 'GET' ? undefined : body, headers: origin === null ? {} : { Origin: origin || d.origin } });
  let was = await nums(d);
  const ok = await post('phone|es|visit.new,run.career,run.career');
  let now = await nums(d);
  C.check('B a good message is 204 and adds up', ok.status === 204 && same(diff(was, now), { 'visit.new': 1, 'run.career': 2 }), diff(was, now));
  C.check('B no cookie, not cached', !ok.headers.get('set-cookie') && ok.headers.get('cache-control') === 'no-store');
  C.check('B kept by day, device and language alone', now.rows.every(r => Object.keys(r).sort().join() === 'day,dev,e,lang,n'), now.rows[0]);
  was = now;
  await post('phone|es|visit.new,hello'); await post('phone|es|' + 'visit.new,'.repeat(100)); await post('phone|es|visit.new', 'https://example.com'); await post('phone|es|visit.new', null);
  const g = await post('', undefined, 'GET');
  now = await nums(d);
  C.check('B made up, long, from another site or from nowhere: nothing', same(diff(was, now), {}), diff(was, now));
  C.check('B a GET is a 404', g.status === 404, g.status);
  const page = await (await fetch(d.origin + '/live/stats')).text();
  C.check('B the page draws, unindexed', /Drift Fever counts/.test(page) && /noindex/.test(page) && !/<script/.test(page));
  C.check('B an unknown path is still a 404', (await fetch(d.origin + '/live/other')).status === 404);

  console.log('\nC  the game');
  const b = process.env.PLAYWRIGHT_BROWSERS_PATH; const exe = b && fs.readdirSync(b).map(x => b + '/' + x + '/chrome-linux/chrome').find(p => /chromium-/.test(p) && fs.existsSync(p));
  browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const settle = p => p.waitForFunction(() => window.__loop && window.__loop.app && ['free', 'title'].includes(window.__loop.app.state) && window.__ready, null, { timeout: 180000, polling: 250 });
  const open = async (test, q) => {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
    if (test) await ctx.addInitScript(() => { window.__countTest = '/live/count'; });
    const p = await ctx.newPage(), sent = [];
    p.on('request', r => { if (r.url().includes('/live/count')) sent.push(r.postData()); });
    await p.goto(d.origin + '/?renderer=webgl2' + (q || ''), { waitUntil: 'load', timeout: 120000 }); await settle(p);
    return { ctx, p, sent };
  };
  const flushed = async p => { await p.evaluate(() => window.dispatchEvent(new Event('pagehide'))); await sleep(800); };
  was = await nums(d);
  const v = await open(true);
  await flushed(v.p); now = await nums(d);
  C.check('C a first visit is one new', same(diff(was, now), { 'visit.new': 1 }), diff(was, now)); was = now;
  await v.p.reload({ waitUntil: 'load' }); await settle(v.p); await flushed(v.p); now = await nums(d);
  C.check('C a reload the same day is the same', same(diff(was, now), { 'visit.same': 1 }), diff(was, now)); was = now;
  await v.p.evaluate(() => { const o = JSON.parse(localStorage.getItem('driftfever.cg.count')), y = new Date(Date.now() - 86400000), s = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); o.first = s; o.last = s; localStorage.setItem('driftfever.cg.count', JSON.stringify(o)); });
  await v.p.reload({ waitUntil: 'load' }); await settle(v.p); await flushed(v.p); now = await nums(d);
  C.check('C first seen yesterday is the next day', same(diff(was, now), { 'visit.d1': 1 }), diff(was, now)); was = now;
  await v.p.evaluate(() => { const L = window.__loop; L.startRun(L.careerSpec(0)); });
  await flushed(v.p); now = await nums(d);
  C.check('C a run begun, the device\'s first', same(diff(was, now), { 'run.career': 1, 'first.run': 1 }), diff(was, now)); was = now;
  C.check('C what is sent is only the list\'s words', v.sent.length >= 4 && v.sent.every(x => parseCount(x)), v.sent);
  C.check('C no cookies', (await v.ctx.cookies()).length === 0);
  await v.ctx.close();
  const k = await open(false); await flushed(k.p); now = await nums(d);
  C.check('C known answer: under automation, on a localhost, nothing is sent', k.sent.length === 0 && same(diff(was, now), {}), { sent: k.sent }); await k.ctx.close();
} finally { if (browser) await browser.close(); await d.stop(); }

const s = await startDev(8842, { STATS_KEY: 'only-for-this-probe' });
try {
  C.check('B STATS_KEY set: no key is a 404, the key opens it', (await fetch(s.origin + '/live/stats')).status === 404 && (await nums(s, 'only-for-this-probe')) !== null);
} finally { await s.stop(); }
process.exit(C.done() ? 0 : 1);
