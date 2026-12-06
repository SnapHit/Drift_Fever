/* AN IPHONE'S SAFARI (7 December 2026, a play tester on an iPhone, on its
   side in Safari with its bars and tab bar showing: "so much stuff on the
   screen lol dunno where to look"). Safari is played here by Chromium
   told what Safari says: no Fullscreen API and navigator.standalone
   false. At 852x290 (the game's room under Safari's bars on its side) and
   852x393 (from the Home Screen), from an empty save, in the park:
   1. the full screen button shows on Safari and pulses on its side;
      pressed, it shows how to add the game to the Home Screen; any tap
      closes that; then the button stops pulsing;
   2. from the Home Screen (standalone true) the button is hidden;
   3. under 340 px tall the map is hidden, the slider no taller than a
      quarter of the screen, and nothing of the HUD overlaps another (the
      goal, the buttons, the pedals, the slider, the score);
   4. BRAKE is no taller than 38 per cent of the screen.
   Known answer: a desktop Chromium with neither (the Fullscreen API
   there, no standalone) shows the button and never the help.

   node game/test/start/iphone.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2';
const SAFARI = standalone => `Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false }); Object.defineProperty(Document.prototype, 'webkitFullscreenEnabled', { get: () => false }); Object.defineProperty(Navigator.prototype, 'standalone', { get: () => ${standalone} });`;
async function open(env, w, h, init) {
  const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: true, init });
  await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  await pg.page.evaluate(() => { const F = window.__feel; F.draw = false; window.__clock = window.__clock || 1000; for (let i = 0; i < 30; i++) { window.__clock += 16.7; F.frame(window.__clock); } });
  return pg;
}
const layout = page => page.evaluate(() => {
  const pick = ['#exit', '#fs', '#snd', '#plist', '#restart', '#park', '#totalN', '#speed', '#map', '#pads .slider', '#pads .go', '#pads .brake'];
  const out = {};
  for (const s of pick) { const e = document.querySelector(s); if (!e || e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') continue; let b = e.getBoundingClientRect(); if (s === '#totalN' || s === '#speed') { const r = document.createRange(); r.selectNodeContents(e); b = r.getBoundingClientRect(); }   /* the digits, not their full width row */
    if (b.width && b.height) out[s] = [b.left, b.top, b.right, b.bottom].map(Math.round); }
  const hits = [], k = Object.keys(out);
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = out[k[i]], c = out[k[j]]; if (a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]) hits.push(k[i] + ' x ' + k[j]); }
  return { out, hits, h: innerHeight };
});
const env = await R.start();
try {
  const pg = await open(env, 852, 290, SAFARI(false)), p = pg.page;
  const fs = await p.evaluate(() => { const b = document.querySelector('#fs'); return { shown: !b.hidden, pulse: b.classList.contains('nudge') }; });
  say(fs.shown && fs.pulse, '1. Safari on its side: the full screen button shows (' + fs.shown + ') and pulses (' + fs.pulse + ')');
  await p.evaluate(() => document.querySelector('#fs').click());
  const help = await p.evaluate(() => { const h = document.querySelector('#homehelp'); return h && !h.hidden ? h.innerText.replace(/\s+/g, ' ') : null; });
  say(!!help && /Add to Home Screen/.test(help), '   pressed, it shows how: "' + help + '"');
  const card = await p.evaluate(() => { const b = document.querySelector('#homehelp .card').getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; });
  say(card[0] >= 0 && card[1] <= card[2], '   the card fits the 290 px (' + card.map(Math.round).join(', ') + ')');
  await p.touchscreen.tap(400, 150);
  const after = await p.evaluate(() => { const F = window.__feel; for (let i = 0; i < 5; i++) { window.__clock += 16.7; F.frame(window.__clock); } return { closed: document.querySelector('#homehelp').hidden, pulse: document.querySelector('#fs').classList.contains('nudge') }; });
  say(after.closed && !after.pulse, '   a tap closes it (' + after.closed + '), and the button stops pulsing (' + !after.pulse + ')');
  const L = await layout(p);
  say(!L.out['#map'] && !L.hits.length, '3. at 852x290 the map is hidden and nothing overlaps: ' + (L.hits.join('; ') || 'none'));
  const sl = L.out['#pads .slider'], br = L.out['#pads .brake'];
  say(sl && sl[3] - sl[1] <= 0.25 * L.h + 1, '   the slider is ' + (sl[3] - sl[1]) + ' px tall of ' + L.h);
  say(br && br[3] - br[1] <= 0.38 * L.h + 1, '4. BRAKE is ' + (br[3] - br[1]) + ' px tall of ' + L.h);
  say(!pg.errors.length, '   no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
  const home = await open(env, 852, 393, SAFARI(true));
  const hs = await home.page.evaluate(() => document.querySelector('#fs').hidden);
  const H = await layout(home.page);
  say(hs, '2. from the Home Screen the full screen button is hidden (' + hs + ')');
  say(!!H.out['#map'] && !H.hits.length, '   at 852x393 the map shows and nothing overlaps: ' + (H.hits.join('; ') || 'none'));
  await home.close();
  const desk = await open(env, 852, 393, null);
  const d = await desk.page.evaluate(() => { document.querySelector('#fs').click(); const h = document.querySelector('#homehelp'); return { shown: !document.querySelector('#fs').hidden, help: !!(h && !h.hidden) }; });
  say(d.shown && !d.help, 'known answer: a browser with the Fullscreen API shows the button and never the help (' + JSON.stringify(d) + ')');
  await desk.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
