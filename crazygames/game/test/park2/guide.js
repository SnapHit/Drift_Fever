/* THE GUIDED GOALS (6 December 2026, LOOP.PARK.GUIDE), after three play
   testers could not say what to do in the park. A stranger's address as
   it ships, from an empty save, on a phone on its side, by the probe's
   thumb on the slider and BRAKE:
   1. landing: the readout first says what the steps are for (LEARN TO
      DRIFT IN 4 QUICK STEPS / THEN YOUR FIRST RACE), then step 1 of 4,
      DRIVE THROUGH THE GATE, with
      an arrow (straight ahead, about 0 degrees) and the metres, and a
      beam stands on the gate;
   2. driving straight on through the gate: DONE +50, the coins paid, the
      save says 1 done, then goal 2, SLIDE: HOLD BRAKE AND STEER, no arrow;
   3. a held slide: done, goal 3, SLIDE PAST THE DONUT PILLAR, the beam
      on the pillar;
   4. a slide near the pillar: done, goal 4, the career arch, its arrow
      and beam;
   5. a reload: the next goal is kept (the save's park.guide);
   6. through the arch: the career starts, and the save has all 4 done;
      back in the park nothing is guided any more.
   Known answer: ?clean=1, the game before the clean first minute, shows
   no goal.

   node game/test/park2/guide.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2';
const LIB = `
  window.__s = n => { const F = window.__feel; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  window.__read = () => { const b = document.querySelector('#park'), a = document.querySelector('#parkA'), pk = window.__feel.scene.park();
    return { shown: !!b && !b.hidden, cls: b ? b.className : '', text: (document.querySelector('#parkT') || {}).textContent || '', dist: (document.querySelector('#parkW') || {}).textContent || '', arrow: a && getComputedStyle(a).display !== 'none' ? a.style.transform : null, beam: pk ? pk.guideState() : null, guide: window.__loop.save.state.park.guide || 0, coins: window.__loop.save.state.coins, state: window.__loop.app.state }; };
  window.__put = (x, z, yaw) => { const c = window.__feel.world.car; c.x = x; c.z = z; c.yaw = yaw; c.wvx = 0; c.wvz = 0; c.r = 0; };
`;
const env = await R.start();
try {
  const pg = await R.openPage(env, { width: 844, height: 390 }, Q, { touch: true }), page = pg.page;
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const r = await page.evaluate(LIB + `(() => {
    const F = window.__feel, I = F.input.touch, out = {}; F.draw = false; window.__clock = window.__clock || 1000;
    __s(5); out.land = __read(); __s(215); out.step1 = __read();
    I.slide(0); let t = 0; while (__read().guide < 1 && t++ < 600) __s(1); out.gateAt = t; out.done1 = __read(); __s(100); out.goal2 = __read(); I.slide(null); __s(60);
    I.slide(0); __s(90); I.slide(-1); I.press('hb', true); t = 0; while (__read().guide < 2 && t++ < 400) __s(1); I.press('hb', false); I.slide(null); __s(100); out.goal3 = __read();
    const D = window.__loop.app.track.park.donut; __put(D.x + 22, D.z + 30, 0); I.slide(0); __s(70); I.slide(-0.9); I.press('hb', true); t = 0; while (__read().guide < 3 && t++ < 400) __s(1); I.press('hb', false); I.slide(null); __s(100); out.goal4 = __read();
    return out;
  })()`);
  say(r.land.shown && /^LEARN TO DRIFT IN 4 QUICK STEPS$/.test(r.land.text) && /^THEN YOUR FIRST RACE$/.test(r.land.dist) && r.land.arrow === null && r.land.beam && r.land.beam.on, '1. landing: what the steps are for first: "' + r.land.text + '" / "' + r.land.dist + '", beam on the gate');
  const G = r.step1;
  say(G.shown && /goal/.test(G.cls) && /^STEP 1 OF 4 · DRIVE THROUGH THE GATE$/.test(G.text) && /\d+\s+m/.test(G.dist) && G.arrow !== null && G.beam && G.beam.on, '   then, 3.5 s on: "' + G.text + '" ' + G.dist + ', arrow ' + G.arrow + ', beam ' + JSON.stringify(G.beam));
  say(/DONE\s+\+50/.test(r.done1.text) && r.done1.guide === 1 && r.done1.coins >= 50, '2. through the gate after ' + r.gateAt + ' frames: "' + r.done1.text + '", ' + r.done1.coins + ' coins, ' + r.done1.guide + ' done');
  say(/^STEP 2 OF 4 · SLIDE: HOLD BRAKE AND STEER$/.test(r.goal2.text) && r.goal2.arrow === null && !r.goal2.beam.on, '   then "' + r.goal2.text + '", no arrow, no beam');
  say(r.goal3.guide === 2 && /^STEP 3 OF 4 · SLIDE PAST THE DONUT PILLAR$/.test(r.goal3.text) && r.goal3.beam.on, '3. a held slide: "' + r.goal3.text + '" ' + r.goal3.dist + ', beam at ' + r.goal3.beam.x + ',' + r.goal3.beam.z);
  say(r.goal4.guide === 3 && /^STEP 4 OF 4 · NOW RACE: DRIVE THROUGH THE CAREER ARCH$/.test(r.goal4.text) && r.goal4.beam.on && r.goal4.arrow !== null, '4. a slide by the pillar: "' + r.goal4.text + '" ' + r.goal4.dist + ', arrow ' + r.goal4.arrow);
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const after = await page.evaluate(LIB + `(() => { window.__clock = window.__clock || 1000; window.__feel.draw = false; __s(5); return __read(); })()`);
  say(after.guide === 3 && /^STEP 4 OF 4/.test(after.text), '5. after a reload the next goal is kept: "' + after.text + '"');
  const arch = await page.evaluate(LIB + `(() => { const X = window.__loop.app.track.park.exit, I = window.__feel.input.touch; __put(X.x + 30, X.z, Math.PI / 2); I.slide(0); let t = 0; while (window.__loop.app.state === 'free' && t++ < 400) __s(1); I.slide(null); return { state: window.__loop.app.state, guide: window.__loop.save.state.park.guide, key: window.__loop.app.spec && window.__loop.app.spec.key }; })()`);
  say(arch.state !== 'free' && arch.guide === 4 && /career:0/.test(arch.key || ''), '6. through the arch: ' + arch.state + ' ' + arch.key + ', ' + arch.guide + ' done');
  const back = await page.evaluate(LIB + `(() => { window.__loop.action('title'); window.__loop.startFree(); __s(5); return __read(); })()`);
  say(!/goal/.test(back.cls), '   back in the park nothing is guided (' + (back.cls || 'no class') + ', "' + back.text + '")');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
  const old = await R.openPage(env, { width: 844, height: 390 }, Q.replace('clean=2', 'clean=1'), { touch: true });
  await old.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const o = await old.page.evaluate(LIB + `(() => { window.__clock = window.__clock || 1000; __s(5); return __read(); })()`);
  say(!/goal/.test(o.cls), 'known answer: ?clean=1 shows no goal (' + (o.cls || 'no class') + '): ' + (!/goal/.test(o.cls) ? 'CAUGHT' : 'MISSED'));
  await old.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
