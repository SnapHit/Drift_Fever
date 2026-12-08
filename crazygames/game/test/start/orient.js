/* THE PHONE'S BEST SHAPE (6 December 2026, by the author's word: a
   flashing full screen button once the phone is turned, and "if they
   choose to ignore both all good but let's just add a message after a
   sensible number of seconds"; ui/hud.js NUDGE). A stranger's address
   as it ships, landing in the park:
   1. a phone held upright (390x844, touch): the turn icon shows, the
      full screen button does not pulse, and after NUDGE.AFTER seconds
      one line says to turn the phone and go full screen; it goes after
      NUDGE.SHOWN seconds and never comes back that visit;
   2. a phone on its side (844x390, touch): the full screen button
      pulses, and the line says to go full screen;
   3. on its side where the browser has no full screen (the button
      hidden, as on an iPhone's Safari): nothing pulses and no line;
   4. upright, a career run's countdown card is never covered by the line
      (8 December 2026; known answer: 4972fa7, where it is);
   Known answer: a desktop (1280x720, no touch) gets none of it.

   node game/test/start/orient.js */
import * as R from '../feel/lib.js';
import { NUDGE } from '../../src/ui/hud.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const READ = `((after, shown, noFs) => {
  const F = window.__feel; F.draw = false; window.__clock = window.__clock || 1000;
  const fs = document.querySelector('#fs'); if (noFs) fs.hidden = true;
  const step = s => { for (let i = 0; i < Math.round(s * 60); i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const vis = q => { const e = document.querySelector(q); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; };
  const out = {};
  step(1); out.start = { rotate: vis('#rotate'), pulse: fs.classList.contains('nudge'), line: vis('#orient') };
  step(after - 1.5); out.before = vis('#orient');
  step(1); out.at = { line: vis('#orient'), text: (document.querySelector('#orient') || {}).textContent || '' };
  const r = document.querySelector('#orient').getBoundingClientRect(); out.rect = [r.left, r.top, r.right, r.bottom].map(Math.round);
  step(shown + 0.5); out.gone = !vis('#orient');
  step(after + 2); out.again = vis('#orient');
  return out;
})`;
/* 4. (8 December 2026: upright, the line sat over "Drive a clean lap" on a race's card) the countdown's card is never covered: the line due while it is up waits for it to go; a line already up when a card comes goes, and is said once the card has gone */
const CARD = `((after) => {
  const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000;
  const step = s => { for (let i = 0; i < Math.round(s * 60); i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const vis = q => { const e = document.querySelector(q); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0; };
  const watch = s => { const o = { card: 0, both: 0, lineAfter: 0 }; for (let i = 0; i < Math.round(s * 60); i++) { step(1 / 60); const c = vis('#missions'), l = vis('#orient'); if (c) o.card++; if (c && l) o.both++; if (!c && l) o.lineAfter++; } return o; };
  const out = {};
  step(after - 2); L.startRun(L.careerSpec(0)); out.due = watch(16);
  return out;
})`;
const CARD2 = `((after) => {
  const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000;
  const step = s => { for (let i = 0; i < Math.round(s * 60); i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const vis = q => { const e = document.querySelector(q); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0; };
  step(after + 0.5); const up = vis('#orient'); L.startRun(L.careerSpec(0)); step(1 / 60);
  return { up, card: vis('#missions'), line: vis('#orient') };
})`;
const env = await R.start();
try {
  const run = async (vp, touch, noFs) => {
    const pg = await R.openPage(env, vp, Q, { touch });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const r = await pg.page.evaluate(`${READ}(${NUDGE.AFTER}, ${NUDGE.SHOWN}, ${!!noFs})`); r.errors = pg.errors.slice(0, 2); await pg.close(); return r;
  };
  const up = await run({ width: 390, height: 844 }, true), side = await run({ width: 844, height: 390 }, true), bare = await run({ width: 844, height: 390 }, true, true), desk = await run({ width: 1280, height: 720 }, false);
  say(up.start.rotate && !up.start.pulse && !up.start.line && !up.before, '1. upright: the turn icon shows, the full screen button still, no line before ' + NUDGE.AFTER + ' s');
  say(up.at.line && up.at.text === NUDGE.WORDS.both && up.gone && !up.again, '   at ' + NUDGE.AFTER + ' s "' + up.at.text + '" at ' + up.rect.join(',') + ', gone after ' + NUDGE.SHOWN + ' s, not again (' + up.gone + ', ' + !up.again + ')');
  say(!side.start.rotate && side.start.pulse && side.at.line && side.at.text === NUDGE.WORDS.full && side.gone && !side.again, '2. on its side: no turn icon, the full screen button pulses, then "' + side.at.text + '" at ' + side.rect.join(','));
  say(!bare.start.pulse && !bare.at.line, '3. on its side with no full screen: nothing pulses and no line (' + bare.start.pulse + ', ' + bare.at.line + ')');
  say(!desk.start.rotate && desk.start.pulse && !desk.at.line, 'known answer: a desktop gets no turn icon and no line, and its full screen button pulses from the start, its own nudge since 8 December 2026 (' + [desk.start.rotate, desk.start.pulse, desk.at.line].join(', ') + ')');
  const cardRun = async src => { const pg = await R.openPage(env, { width: 390, height: 844 }, Q, { touch: true }); await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 }); const r = await pg.page.evaluate(src); r.errors = pg.errors.slice(0, 2); await pg.close(); return r; };
  const due = await cardRun(`${CARD}(${NUDGE.AFTER})`), came = await cardRun(`${CARD2}(${NUDGE.AFTER})`);
  say(due.due.card > 0 && due.due.both === 0 && due.due.lineAfter > 0, '4. upright, the line due while a career run\'s card is up: never over it (' + due.due.both + ' frames of ' + due.due.card + ' with the card), said after it has gone (' + due.due.lineAfter + ' frames)');
  say(came.up && came.card && !came.line, '   the line already up when the card comes: it goes (up ' + came.up + ', card ' + came.card + ', line after ' + came.line + ')');
  say(![up, side, bare, desk, due, came].some(r => r.errors.length), 'no page errors ' + [up, side, bare, desk, due, came].map(r => r.errors.join(' | ')).join(''));
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
