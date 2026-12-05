/* STEERING DRIVES (6 December 2026, the first outside player's word,
   taken by the author: the accelerator built into the steering by
   default, with a toggle for other grips; input/pads.js AUTO_GO). A
   stranger's address as it ships, on a phone on its side, in the park,
   by the probe's own thumb on the slider and pedals:
   1. a thumb resting on the slider, centred, GO never touched, drives:
      the car gathers speed and GO shows lit;
   2. BRAKE with the thumb still on the slider, centred, slows the car;
   3. the slider over with BRAKE, the thumb on the slider, slides;
   4. the thumb off the slider, BRAKE held with the car stopped,
      reverses it (the slider's throttle would block that, so it must be
      off the slider);
   5. AUTO GO off (the title's toggle) and the same resting thumb: the
      car does not move; the choice is kept on the device and the title
      reads AUTO GO OFF.
   Known answer: 5 is it, the toggle off.

   node game/test/newplay/autogo.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const STEPS = `
  window.__step = (n, f) => { const F = window.__feel; for (let i = 0; i < n; i++) { if (f) f(i); window.__clock += 1000 / 60; F.frame(window.__clock); } };
  window.__fwd = () => { const c = window.__feel.world.car; return c.wvx * -Math.sin(c.yaw) + c.wvz * -Math.cos(c.yaw); };
  window.__park = () => { const c = window.__feel.world.car; c.x = 0; c.z = 60; c.yaw = 0; c.wvx = 0; c.wvz = 0; c.r = 0; };
`;

const env = await R.start();
try {
  const pg = await R.openPage(env, { width: 844, height: 390 }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2', { touch: true }), page = pg.page;
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const r = await page.evaluate(STEPS + `(() => {
    const F = window.__feel, I = F.input.touch, out = {};
    F.draw = false; window.__clock = window.__clock || 1000;
    if (window.__loop.app.ground && window.__loop.app.ground.park) window.__loop.app.ground.park.exit = null;
    out.autoAtStart = I.autoGo;
    __park(); __step(10);
    I.slide(0); __step(150);
    out.drive = { speed: +__fwd().toFixed(2), lit: document.querySelector('#pads .go').classList.contains('auto') };
    I.press('hb', true); __step(90);
    out.brake = { speed: +__fwd().toFixed(2) };
    I.press('hb', false);
    __park(); I.slide(0); __step(150);
    I.slide(1); I.press('hb', true); let slid = 0; __step(90, () => { if (F.world.car.drifting) slid++; });
    I.press('hb', false); I.slide(null);
    out.slide = { frames: slid };
    __park(); __step(30);
    I.press('hb', true); __step(120); out.reverse = { speed: +__fwd().toFixed(2) }; I.press('hb', false);
    __park(); __step(30);
    I.setAutoGo(false);
    I.slide(0); __step(150); out.off = { speed: +__fwd().toFixed(2), lit: document.querySelector('#pads .go').classList.contains('auto'), stored: localStorage.getItem('driftfever.cg.autogo') };
    I.slide(null);
    return out;
  })()`);
  say(r.autoAtStart === true, 'AUTO GO is on for a stranger (' + r.autoAtStart + ')');
  say(r.drive.speed > 20 && r.drive.lit, '1. a resting thumb on the slider drives: ' + r.drive.speed + ' m/s after 2.5 s, GO lit ' + r.drive.lit);
  say(r.brake.speed < r.drive.speed - 8, '2. BRAKE with the thumb on the slider slows the car: ' + r.drive.speed + ' to ' + r.brake.speed + ' m/s in 1.5 s');
  say(r.slide.frames > 30, '3. the slider over with BRAKE slides: drifting ' + r.slide.frames + ' of 90 frames');
  say(r.reverse.speed < -0.5, '4. the thumb off, BRAKE held at a standstill reverses: ' + r.reverse.speed + ' m/s');
  say(Math.abs(r.off.speed) < 0.5 && !r.off.lit && r.off.stored === '0', 'known answer, 5. AUTO GO off: the resting thumb leaves the car at ' + r.off.speed + ' m/s, GO unlit, kept as ' + r.off.stored + ': CAUGHT');
  await page.evaluate(() => window.__loop.action('title'));
  await page.waitForTimeout(300);
  const label = await page.evaluate(() => { const b = document.querySelector('[data-action="autogo"]'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : null; });
  say(label && /AUTO GO OFF/.test(label), '   the title reads ' + label);
  await page.evaluate(() => window.__loop.action('autogo'));
  const back = await page.evaluate(() => ({ on: window.__feel.input.touch.autoGo, label: (document.querySelector('[data-action="autogo"]') || {}).innerText }));
  say(back.on === true && /ON/.test(back.label || ''), '   and pressed, it is on again (' + (back.label || '').replace(/\s+/g, ' ') + ')');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
