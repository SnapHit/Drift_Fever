/* THE WAIT, AND A FILE THAT DOES NOT COME (25 December 2026). The game is
   about 120 files. Until then the wordmark was drawn by the last of them,
   so a visitor on a slow line had an empty dark page for seconds, and one
   lost file left it empty for good, with nothing said and nobody counted.
   As a stranger's phone, from an empty profile, with the game's files held
   up or lost on the way:
     1. before any of the game's code the wordmark is on the screen, alone,
        and after a second a line moves under it;
     2. a file lost once: the page loads itself again and the park comes,
        the wordmark gone and the tries forgotten; the same for a returning
        player, who gets the title;
     3. a file lost every time: two loads more by itself, then the words and
        TRY AGAIN, in three languages, inside the screen at five sizes, no
        text under 12 px, the button at least 44; pressed with the file back,
        the game starts;
     4. a wait of 20 s is said, with the same button, and the game still
        starts when its files come;
     5. with no storage to count its tries in, it never loads itself again.
   Known answer: the page without the two (as it was): one lost file, and
   it is empty.

   node game/test/start/wait.js [--shots <dir>]   (from crazygames/) */
import fs from 'node:fs';
import * as R from '../feel/lib.js';

const args = process.argv.slice(2), SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const env = await R.start(), sleep = ms => new Promise(r => setTimeout(r, ms));
/* a phone's page that is opened and not waited for. o: { size, locale, q, init, lose (n) => is the n-th asking for ui/hud.js lost, hold: main.js waits for this promise, html (text) => the page changed } */
async function open(o) {
  const [w, h] = o.size || [390, 664], c = await env.browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, locale: o.locale || 'en-AU' }), p = await c.newPage(), P = { p, c, asked: 0, loads: 0, errors: [] };
  p.on('pageerror', e => P.errors.push(String(e).slice(0, 160))); p.on('request', r => { if (r.isNavigationRequest()) P.loads++; });
  if (o.init) await p.addInitScript(o.init);
  if (o.lose) await p.route('**/src/ui/hud.js', r => (o.lose(++P.asked) ? r.abort('connectionreset') : r.continue()));
  if (o.hold) await p.route('**/src/main.js', async r => { await o.hold; await r.continue().catch(() => {}); });
  if (o.html) await p.route(u => u.pathname === '/', async r => { const a = await r.fetch(); await r.fulfill({ response: a, body: o.html(await a.text()) }); });
  await p.goto(env.url + '?renderer=webgl2' + (o.q || ''), { waitUntil: 'commit', timeout: 60000 });
  return P;
}
const look = P => P.p.evaluate(() => {
  const on = e => !!e && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && e.getBoundingClientRect().width > 1, S = document.getElementById('splash'), img = S && S.querySelector('img'), b = S && S.querySelector('button'), t = S && S.querySelector('p'), bar = S && S.querySelector('i'), out = [];
  if (S) for (const e of [img, on(t) && t, on(b) && b].filter(Boolean)) { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.top < -0.5 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) out.push('outside ' + e.tagName); if (e !== img && parseFloat(getComputedStyle(e).fontSize) < 12) out.push('small text'); if (e === t && img.getBoundingClientRect().bottom > r.top) out.push('the words over the wordmark'); if (e === b && r.height < 44) out.push('button ' + Math.round(r.height)); }
  return { mark: on(img) && img.complete && img.naturalWidth > 0, bar: on(bar), text: on(t) ? t.textContent : '', button: on(b) ? b.textContent : '', out, ready: window.__ready === true, state: window.__loop ? window.__loop.app.state : null, tries: (() => { try { return sessionStorage.getItem('driftfever.cg.again'); } catch (e) { return 'none'; } })(), code: !!window.__loop, paint: performance.getEntriesByName('first-contentful-paint').length > 0, words: document.body.innerText.trim() };
}).catch(() => null);
const until = async (P, f, ms) => { const end = Date.now() + ms; let l = null; while (Date.now() < end) { l = await look(P); if (l && f(l)) return l; await sleep(60); } return l; };
const shot = async (P, n) => { if (SHOTS) await P.p.screenshot({ path: SHOTS + '/' + n + '.png', timeout: 120000 }); };
try {
  { let go; const P = await open({ hold: new Promise(r => { go = r; }) }), l = await until(P, x => x.mark && x.paint, 8000);
    say(l && l.mark && l.paint && !l.code && !l.text, '1. before any of the game\'s code, the wordmark is on the screen, and no words'); await sleep(1700); const m = await look(P); await shot(P, 'wait'); say(!l.bar && m.bar && !m.code, '   the line under it comes after a second, not at once'); go();
    const r = await until(P, x => x.ready, 90000); say(r && r.state === 'free' && !r.mark && !r.bar, '   then the park, the wordmark gone (' + (r && r.state) + ')'); say(!P.errors.length, '   no page errors ' + P.errors.slice(0, 2)); await P.c.close(); }
  { const P = await open({ lose: n => n === 1 }), r = await until(P, x => x.ready, 120000);
    say(r && r.ready && r.state === 'free' && P.loads === 2 && r.tries === null && !r.mark, '2. one file lost once: loaded ' + P.loads + ' times, then the park (' + (r && r.state) + '), the tries forgotten'); await P.c.close(); }
  { const P = await open({ lose: n => n === 1, q: '&start=title' }), r = await until(P, x => x.ready, 120000);
    say(r && r.ready && r.state === 'title' && P.loads === 2 && r.tries === null && !r.mark, '   and the title for ?start=title (' + (r && r.state) + ')'); await P.c.close(); }
  let first = true;
  for (const [loc, lang, word] of [['en-AU', 'en', 'Try again'], ['es-MX', 'es', 'Intentar de nuevo'], ['zh-CN', 'zh', '再试一次']]) for (const size of [[390, 664], [320, 480], [440, 956], [667, 270], [1280, 720]]) {
    if (!first && lang !== 'en' && size[0] === 440) continue;
    let lost = true; const P = await open({ lose: () => lost, locale: loc, size }), l = await until(P, x => x.button, 30000), loads = P.loads; await shot(P, 'lost-' + lang + '-' + size[0]);
    say(l && l.mark && l.button === word && l.text.length > 8 && !l.bar && !l.out.length && loads === 3, '3. lost every time, ' + lang + ' ' + size.join('x') + ': after ' + loads + ' loads "' + (l && l.text) + '" [' + (l && l.button) + '] ' + (l ? l.out.join(', ') : ''));
    if (size[0] === 390) { lost = false; await P.p.getByRole('button', { name: word }).tap(); const r = await until(P, x => x.ready, 90000); say(r && r.state === 'free' && !r.mark, '   the button, with the file back: ' + (r && r.state)); }
    first = false; await P.c.close();
  }
  { let go; const fast = 'const T = window.setTimeout; window.setTimeout = (f, ms, ...a) => T(f, ms === 20000 ? 1500 : ms, ...a);', P = await open({ hold: new Promise(r => { go = r; }), init: fast }), l = await until(P, x => x.button, 9000); await shot(P, 'slow');
    say(l && /slow/.test(l.text) && l.bar && !l.out.length && P.loads === 1, '4. a wait of 20 s (here 1.5) is said: "' + (l && l.text) + '" [' + (l && l.button) + '], the line still moving'); go(); const r = await until(P, x => x.ready, 90000); say(r && r.state === 'free' && !r.mark && !r.text && P.loads === 1, '   and the game still starts when its files come'); await P.c.close(); }
  { const P = await open({ lose: () => true, init: "Object.defineProperty(window, 'sessionStorage', { get() { throw new Error('no storage'); } });" }), l = await until(P, x => x.button, 15000); await sleep(3000); say(l && l.button && P.loads === 1, '5. no storage to count in: it says so at once and never loads itself again (' + P.loads + ' load)'); await P.c.close(); }
  { const old = t => t.replace(/<div id="splash">[\s\S]*?<\/script>\n/, '').replace(' onerror="__lost()"', ''), P = await open({ lose: n => n === 1, html: old }); await sleep(9000); const l = await look(P); say(l && !l.mark && !l.words && !l.ready && P.loads === 1, 'known answer: the page as it was, one file lost once: nothing on it after 9 s, and it was never tried again: ' + (l && !l.mark && !l.words && P.loads === 1 ? 'CAUGHT' : 'MISSED')); await P.c.close(); }
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
