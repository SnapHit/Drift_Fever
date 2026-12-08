/* NUDGES THAT GIVE UP (9 December 2026, src/ui/nudge.js). From the
   author: "we also need to cater to players who don't actually want to
   rotate their phones or go fullscreen ... If we nudge them
   indefinitely we're only going to annoy them".
   1. A phone on its side in the park: the full screen button pulses
      until the one line (20 s, for 6 s) has gone, then stops; the visit
      counts as declined.
   2. A phone held upright (9 December 2026, the author's second ask):
      the turn icon shows until the line has gone; then the full screen
      button pulses for NUDGE_LIMIT.SECONDS; the visit counts as declined.
   3. A desktop: the title's full screen button pulses and stops; in a
      run after it, the HUD's button does not pulse.
   4. A device that has declined NUDGE_LIMIT.VISITS visits: no pulse, no
      turn icon, no line, on a phone or a desktop.
   5. Going full screen (F on a desktop) clears the count.
   Known answer: 20ca63d (before any of it) still pulses and shows the
   turn icon at the end, caught by 1 to 5; 2524597 (the first allowance,
   12 s) drops the turn icon before the line, caught by 1 and 2.
     node game/test/start/nudges.js */
import * as R from '../feel/lib.js';
import { NUDGE_LIMIT } from '../../src/ui/nudge.js';
import { NUDGE } from '../../src/ui/hud.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const PARK = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const TITLE = 'start=title&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const seed = n => `try { localStorage.setItem('${NUDGE_LIMIT.KEY}', JSON.stringify({ declined: ${n} })); } catch (e) {}`;
const STEPPER = `const F = window.__feel; F.draw = false; window.__clock = window.__clock || 1000;
  const step = s => { for (let i = 0; i < Math.round(s * 60); i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const vis = q => { const e = document.querySelector(q); return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0; };
  const stored = () => { try { return JSON.parse(localStorage.getItem('${NUDGE_LIMIT.KEY}') || 'null'); } catch (e) { return 'error'; } };`;
const PHONE = `((secs, after, shown) => { ${STEPPER}
  const fs = document.querySelector('#fs'), snap = () => ({ pulse: fs.classList.contains('nudge'), rotate: vis('#rotate'), line: vis('#orient') });
  const out = {};
  step(1); out.start = snap();
  step(after - 2); out.beforeLine = snap();
  let line = false; for (let i = 0; i < 3 * 60; i++) { step(1 / 60); if (vis('#orient')) line = true; } out.line = line; out.duringLine = snap();
  step(shown); out.afterLine = snap();
  step(secs + 0.5); out.spent = snap(); out.stored = stored();
  return out;
})`;
const DESK = `((secs) => { ${STEPPER}
  const out = {}, L = window.__loop;
  step(1); out.start = !!document.querySelector('#screens .fsbtn.nudge');
  step(secs + 0.5); out.spent = { title: !!document.querySelector('#screens .fsbtn.nudge'), stored: stored() };
  L.startRun(L.careerSpec(0)); step(1); out.run = document.querySelector('#fs').classList.contains('nudge');
  return out;
})`;
const env = await R.start();
try {
  const open = async (size, q, touch, init) => { const pg = await R.openPage(env, size, q, { touch, init }); await pg.page.waitForFunction(q.startsWith('start=park') ? () => window.__loop && window.__loop.app.state === 'free' : () => window.__loop && window.__loop.app.state === 'title', null, { timeout: 180000 }); return pg; };
  const run = async (size, q, touch, src, init) => { const pg = await open(size, q, touch, init); const r = await pg.page.evaluate(src); r.errors = pg.errors.slice(0, 2); await pg.close(); return r; };
  const S = NUDGE_LIMIT.SECONDS, A = NUDGE.AFTER;
  const L = NUDGE.SHOWN;
  const side = await run({ width: 844, height: 390 }, PARK, true, `${PHONE}(${S}, ${A}, ${L})`);
  say(side.start.pulse && side.beforeLine.pulse && side.line && !side.afterLine.pulse && !side.spent.pulse && side.stored && side.stored.declined === 1, `1. a phone on its side: the full screen button pulses from the start (${side.start.pulse}) until the line has been said (${side.beforeLine.pulse}, line ${side.line}) and stops when it has gone (${!side.afterLine.pulse}); the visit counts as declined (${JSON.stringify(side.stored)})`);
  const up = await run({ width: 390, height: 844 }, PARK, true, `${PHONE}(${S}, ${A}, ${L})`);
  say(up.start.rotate && !up.start.pulse && up.beforeLine.rotate && up.line && up.duringLine.rotate, `2. a phone upright: the turn icon shows from the start (${up.start.rotate}), with no pulse yet (${!up.start.pulse}), and stays until the line has gone (at ${A - 1} s ${up.beforeLine.rotate}, with the line ${up.duringLine.rotate})`);
  say(!up.afterLine.rotate && up.afterLine.pulse && !up.spent.pulse && up.stored && up.stored.declined === 1, `   then, still upright, the turn icon goes (${!up.afterLine.rotate}) and the full screen button pulses (${up.afterLine.pulse}) for ${S} s (stopped after: ${!up.spent.pulse}); the visit counts as declined (${JSON.stringify(up.stored)})`);
  const desk = await run({ width: 1280, height: 720 }, TITLE, false, `${DESK}(${S})`);
  say(desk.start && !desk.spent.title && !desk.run, `3. a desktop: the title's full screen button pulses (${desk.start}), has stopped ${S} s on (${!desk.spent.title}), and the HUD's does not pulse in the run after (${!desk.run})`);
  const tiredUp = await run({ width: 390, height: 844 }, PARK, true, `${PHONE}(${S}, ${A}, ${NUDGE.SHOWN})`, seed(NUDGE_LIMIT.VISITS));
  const tiredSide = await run({ width: 844, height: 390 }, PARK, true, `${PHONE}(${S}, ${A}, ${NUDGE.SHOWN})`, seed(NUDGE_LIMIT.VISITS));
  const tiredDesk = await run({ width: 1280, height: 720 }, TITLE, false, `${DESK}(${S})`, seed(NUDGE_LIMIT.VISITS));
  say(!tiredUp.start.rotate && !tiredUp.line && !tiredUp.afterLine.pulse && !tiredSide.start.pulse && !tiredSide.line && !tiredDesk.start && !tiredDesk.run, `4. after ${NUDGE_LIMIT.VISITS} declined visits nothing asks: upright no turn icon (${!tiredUp.start.rotate}) or line (${!tiredUp.line}); on its side no pulse (${!tiredSide.start.pulse}) or line (${!tiredSide.line}); a desktop no pulse on the title (${!tiredDesk.start}) or in a run (${!tiredDesk.run})`);
  /* 5. full screen by F, a real key press */
  const pg = await open({ width: 1280, height: 720 }, TITLE, false, seed(2));
  await pg.page.evaluate(`(() => { ${STEPPER} step(1); })()`);
  await pg.page.keyboard.press('f');
  await pg.page.waitForTimeout(800);
  const took = await pg.page.evaluate(`(() => { ${STEPPER} step(0.2); return { fs: !!document.fullscreenElement, stored: stored() }; })()`);
  await pg.close();
  say(took.fs && took.stored && took.stored.declined === 0, `5. going full screen clears the count: full screen ${took.fs}, stored ${JSON.stringify(took.stored)} (was 2)`);
  say(![side, up, desk, tiredUp, tiredSide, tiredDesk].some(r => r.errors.length), 'no page errors ' + [side, up, desk, tiredUp, tiredSide, tiredDesk].map(r => r.errors.join(' | ')).filter(Boolean).join(' / '));
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
