/* THE OPENING STEPS (LOOP.PARK.GUIDE; 6 December 2026, three since 22
   December: one hook, one number). A stranger's address as it ships, from
   an empty save, on a phone on its side, by the probe's thumb on the
   slider and BRAKE:
   1. landing: the hook first (HOW LONG CAN YOU HOLD A DRIFT? / TWO STEPS,
      THEN YOU RACE), then step 1 of 3, HOLD BRAKE AND STEER TO DRIFT;
   2. a second's drift: DONE +50, the coins paid, step 2 of 3, NOW HOLD
      IT FOR 3 SECONDS, with the seconds counting; a drift let go at two
      seconds starts the count again; a wobble of a tenth does not;
   3. a drift past three seconds: the count runs on to its end and the
      readout says how long it was held (YOU HELD IT FOR n S);
   4. step 3 of 3: the race, by a real touch on the readout, with the
      arch's arrow, metres and beam as well; a reload keeps the step;
   5. the touch starts career track 1, two laps, and the steps are done;
      so does the arch, and on a keyboard Enter (which does nothing on the
      steps before); a slide steered without BRAKE is no step;
   6. a drift that never ends is counted to HOLD_MAX and no further.
   7. ONE DRIFT, HELD ON (25 December 2026): a player who does as told goes
      on holding BRAKE when step 2 says NOW HOLD IT. The count is then the
      drift's own length from the moment it shows, never nought, and the
      one drift does both steps. Until then it wanted a new drift and read
      0.0 s for as long as he held; this probe had always let go first.
      Known answer: made to want a new one again, it reads 0.0 s for 6 s.
   8. A KEYBOARD'S FIRST STEP NAMES W (25 December 2026): HOLD W, THEN
      SPACE AND STEER TO DRIFT, done from a standstill just as it says,
      does the step in 8 s, with W kept or let go as SPACE is pressed.
      Known answer: the words it had, HOLD SPACE AND STEER, done as they
      say, drive the car backwards and never do it.
   Known answers: ?clean=1, the game before the clean first minute, shows
   no step; the readout on the steps before the last takes no touch.

   node game/test/park2/guide.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2';
const LIB = `
  window.__clock = window.__clock || 1000; window.__feel.draw = false;
  window.__s = n => { const F = window.__feel; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  window.__read = () => { const b = document.querySelector('#park'), a = document.querySelector('#parkA'), pk = window.__feel.scene.park(), S = window.__loop.save.state;
    return { cls: b ? b.className : '', text: (document.querySelector('#parkT') || {}).textContent || '', what: (document.querySelector('#parkW') || {}).textContent || '', arrow: a && getComputedStyle(a).display !== 'none' ? a.style.transform : null, beam: pk ? pk.guideState() : null, course: S.park.course || 0, coins: S.coins, state: window.__loop.app.state, key: window.__loop.app.key, laps: window.__loop.app.laps }; };
  window.__put = (x, z, yaw) => { const c = window.__feel.world.car; c.x = x; c.z = z; c.yaw = yaw; c.wvx = 0; c.wvz = 0; c.r = 0; };
  window.__run = () => { const I = window.__feel.input.touch; I.press('hb', false); I.slide(null); __s(60); __put(0, 0, 0); I.slide(0); __s(150); };
`;
const env = await R.start();
const open = async (q, touch) => { const pg = await R.openPage(env, { width: 844, height: 390 }, q, { touch }); await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 }); return pg; };
try {
  const pg = await open(Q, true), page = pg.page;
  const r = await page.evaluate(LIB + `(() => {
    const I = window.__feel.input.touch, out = {};
    __s(5); out.land = __read(); __s(215); out.step1 = __read(); out.tap1 = getComputedStyle(document.querySelector('#park')).pointerEvents;
    __run(); I.slide(1); __s(180); I.slide(0); __s(30); out.steered = __read().course;
    __run(); I.slide(-1); I.press('hb', true); let t = 0; while (__read().course < 1 && t++ < 400) __s(1); out.at = t; out.done1 = __read(); I.press('hb', false); I.slide(null); __s(110); out.step2 = __read();
    __run(); I.slide(-1); I.press('hb', true); __s(125); out.mid = __read(); I.press('hb', false); I.slide(0); __s(50); out.let = __read();
    __run(); I.slide(-1); I.press('hb', true); __s(110); I.press('hb', false); __s(6); I.press('hb', true); __s(60); out.wobble = __read(); __s(100); out.past = __read(); I.press('hb', false); I.slide(0); __s(25); out.done2 = __read(); I.slide(null); __s(170); out.step3 = __read();
    return out;
  })()`);
  say(r.land.text === 'HOW LONG CAN YOU HOLD A DRIFT?' && r.land.what === 'TWO STEPS, THEN YOU RACE' && r.land.arrow === null, '1. landing, the hook: "' + r.land.text + '" / "' + r.land.what + '"');
  say(r.step1.text === 'STEP 1 OF 3 · HOLD BRAKE AND STEER TO DRIFT' && r.step1.arrow === null && !r.step1.beam.on, '   then, 3.5 s on: "' + r.step1.text + '"');
  say(r.steered === 0, '   steering without BRAKE for 3 s is no step (' + r.steered + ' done)');
  say(/^DONE\s+\+50$/.test(r.done1.text) && r.done1.course === 1 && r.done1.coins >= 50, '2. a drift held a second, after ' + r.at + ' frames: "' + r.done1.text + '", ' + r.done1.coins + ' coins');
  say(r.step2.text === 'STEP 2 OF 3 · NOW HOLD IT FOR 3 SECONDS' && /^0\.0 s$/.test(r.step2.what), '   then "' + r.step2.text + '" ' + r.step2.what);
  const mid = parseFloat(r.mid.what), wob = parseFloat(r.wobble.what), past = parseFloat(r.past.what), held = parseFloat((/FOR ([\d.]+) S/.exec(r.done2.text) || [])[1]);
  say(mid > 1.4 && mid < 2.2 && r.let.course === 1 && /^0\.0 s$/.test(r.let.what), '   counting (' + r.mid.what + '), let go at two seconds: from ' + r.let.what + ' again, not done');
  say(wob > 2.2, '   a tenth of a second off BRAKE does not break it (' + r.wobble.what + ')');
  say(past > 3.5 && r.past.course === 1 && /held/.test(r.past.cls), '3. past three seconds the count runs on (' + r.past.what + ')');
  say(held >= 3.5 && r.done2.course === 2 && /\+50$/.test(r.done2.text), '   let go: "' + r.done2.text + '"');
  say(r.step3.text === 'STEP 3 OF 3 · NOW RACE: TAP HERE OR TAKE THE ARCH' && /\d+\s+m/.test(r.step3.what) && r.step3.arrow !== null && r.step3.beam.on && /tap/.test(r.step3.cls), '4. "' + r.step3.text + '" ' + r.step3.what + ', arrow and beam');
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const after = await page.evaluate(LIB + `(() => { __s(10); return __read(); })()`);
  say(after.course === 2 && /^STEP 3 OF 3/.test(after.text), '   after a reload the step is kept: "' + after.text + '"');
  const box = await page.evaluate(() => { const b = document.querySelector('#park').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, e = document.elementFromPoint(x, y); return { x, y, h: b.height, w: b.width, on: !!(e && e.closest('#park')) }; });
  await page.touchscreen.tap(box.x, box.y); await page.waitForTimeout(150);
  const go = await page.evaluate(LIB + `(() => { __s(3); return __read(); })()`);
  say(box.on && go.state === 'countdown' && go.key === 'career:0' && go.laps === 2 && go.course === 3, '5. a real touch on it (' + Math.round(box.w) + ' by ' + Math.round(box.h) + ' px): ' + go.state + ' ' + go.key + ', ' + go.laps + ' laps, ' + go.course + ' done');
  const back = await page.evaluate(LIB + `(() => { window.__loop.action('title'); window.__loop.startFree(); __s(5); return __read(); })()`);
  say(!/goal/.test(back.cls), '   back in the park nothing is guided ("' + back.text + '")');
  const arch = await page.evaluate(LIB + `(() => { const L = window.__loop; L.save.state.career = {}; L.save.state.park.course = 2; L.startFree(); __s(5); const X = L.app.track.park.exit, I = window.__feel.input.touch; __put(X.x + 30, X.z, Math.PI / 2); I.slide(0); let t = 0; while (L.app.state === 'free' && t++ < 400) __s(1); I.slide(null); return __read(); })()`);
  say(arch.state === 'countdown' && arch.key === 'career:0' && arch.course === 3, '   through the arch: ' + arch.state + ' ' + arch.key);
  const max = await page.evaluate(LIB + `(() => { const L = window.__loop, I = window.__feel.input.touch; L.save.state.career = {}; L.save.state.park.course = 1; L.startFree(); __run(); I.slide(1); I.press('hb', true); let t = 0; while (__read().course < 2 && t++ < 1500) __s(1); const o = __read(); o.t = t / 60; I.press('hb', false); I.slide(null); return o; })()`);
  say(max.course === 2 && parseFloat((/FOR ([\d.]+) S/.exec(max.text) || [])[1]) <= 10.1, '6. a drift that never ends stops counting: "' + max.text + '" after ' + max.t.toFixed(1) + ' s');
  const HELD = old => LIB + `(() => { const L = window.__loop, I = window.__feel.input.touch, seen = []; L.save.state.career = {}; L.save.state.park.course = 0; L.startFree(); __s(215); __run(); I.slide(-1); I.press('hb', true); let t = 0;
    while (__read().course < 1 && t++ < 400) __s(1); const at = t;
    for (let i = 0; i < 360 && __read().course < 2; i++) { __s(1); if (${old}) { L.app.guideArmed = false; L.app.guideSlide = 0; } const o = __read(); if (/^STEP 2/.test(o.text)) { seen.push(parseFloat(o.what)); if (!${old} && seen[seen.length - 1] >= 3.6) break; } }
    I.press('hb', false); I.slide(0); __s(25); const end = __read(); I.slide(null); return { at, first: seen[0], least: Math.min(...seen), last: seen[seen.length - 1], n: seen.length, end }; })()`;
  const on = await page.evaluate(HELD(false)), was = await page.evaluate(HELD(true));
  say(on.first > 2 && on.least > 2 && on.last >= 3.5 && on.end.course === 2 && parseFloat((/FOR ([\d.]+) S/.exec(on.end.text) || [])[1]) >= 3.5, '7. one drift held on: step 2 shows it at ' + on.first + ' s, and runs on to ' + on.last + '; let go: "' + on.end.text + '"');
  say(was.last === 0 && was.end.course === 1 && was.n > 200, '   known answer: made to want a new drift, as it did, the count reads ' + was.last + ' s after ' + (was.n / 60).toFixed(1) + ' s of holding: ' + (was.last === 0 && was.end.course === 1 ? 'CAUGHT' : 'MISSED'));
  say(r.tap1 === 'none', 'known answer: the readout takes no touch before the last step (' + r.tap1 + ')');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
  /* a keyboard: Enter, on the last step alone */
  const kb = await open(Q, false);
  await kb.page.evaluate(LIB + `(() => { window.__loop.save.state.park.course = 1; window.__loop.startFree(); __s(5); })()`);
  await kb.page.keyboard.press('w'); await kb.page.keyboard.press('Enter');
  const no = await kb.page.evaluate(`(() => { __s(5); return __read(); })()`);
  await kb.page.evaluate(`(() => { window.__loop.save.state.park.course = 2; __s(5); })()`);
  const key = await kb.page.evaluate(`__read()`);
  await kb.page.keyboard.press('Enter');
  const yes = await kb.page.evaluate(`(() => { __s(3); return __read(); })()`);
  say(no.state === 'free' && /PRESS ENTER/.test(key.text) && yes.state === 'countdown' && yes.key === 'career:0', '5. a keyboard: "' + key.text + '", Enter starts ' + yes.key + '; on step 2 it does nothing (' + no.state + ')');
  /* 8. as the words say, by real keys, from a standstill */
  const says = async (w, both) => { const P = kb.page; await P.evaluate(`(() => { const L = window.__loop; L.save.state.career = {}; L.save.state.park.course = 0; L.startFree(); __s(230); __put(0, 0, 0); __s(5); })()`); const text = (await P.evaluate('__read()')).text;
    if (w) { await P.keyboard.down('KeyW'); await P.evaluate('__s(120)'); } if (w && !both) await P.keyboard.up('KeyW'); await P.keyboard.down('Space'); await P.keyboard.down('ArrowRight');
    const o = await P.evaluate(`(() => { const c = window.__feel.world.car; let t = 0, back = 0; while (__read().course < 1 && t++ < 480) { __s(1); if (-Math.sin(c.yaw) * c.wvx - Math.cos(c.yaw) * c.wvz < -2) back++; } return { t: t / 60, back: back / 60, course: __read().course }; })()`);
    for (const k of ['KeyW', 'Space', 'ArrowRight']) await P.keyboard.up(k); return { text, ...o }; };
  const kept = await says(true, true), gone = await says(true, false), bad = await says(false);
  say(kept.text === 'STEP 1 OF 3 · HOLD W, THEN SPACE AND STEER TO DRIFT', '8. a keyboard: "' + kept.text + '"');
  say(kept.course === 1 && gone.course === 1, '   done as it says, from a standstill: the step done after ' + kept.t.toFixed(1) + ' s of SPACE with W kept, ' + gone.t.toFixed(1) + ' s with W let go');
  say(bad.course === 0 && bad.back > 5, '   known answer: SPACE and steer alone, as it used to say: ' + bad.back.toFixed(1) + ' s of 8 going backwards, the step never done: ' + (bad.course === 0 && bad.back > 5 ? 'CAUGHT' : 'MISSED'));
  say(!kb.errors.length, 'no page errors ' + kb.errors.slice(0, 2).join(' | '));
  await kb.close();
  const old = await open(Q.replace('clean=2', 'clean=1'), true);
  const o = await old.page.evaluate(LIB + `(() => { __s(5); return __read(); })()`);
  say(!/goal/.test(o.cls), 'known answer: ?clean=1 shows no step (' + (o.cls || 'no class') + '): ' + (!/goal/.test(o.cls) ? 'CAUGHT' : 'MISSED'));
  await old.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
