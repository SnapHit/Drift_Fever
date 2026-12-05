/* HOLDING A SLIDE ON THE SLIDER (5 December 2026, after the author: "I
   can no longer hold a slide with the new sliding left and right
   controls ... it's impossible to hold a slide for longer than about a
   second"). In Node, on a flat plane: the park's loan (and any car on
   round 2's handling) brought to speed on GO, a slide kicked with BRAKE
   and the slider, then held by a thumb in several ways for 6 s. How long
   a slide lasts (moving over 10 m/s, past 10 degrees), how long the drift
   controller holds it, the angle, the speed it keeps.
   Bars, for every car a touch player drives as shipped: BRAKE held with
   the slider all the way over holds a slide 2.5 s or more at 20 and 30
   m/s (it slows as it goes: the handbrake takes half the drive and most
   of the rear's grip), half over 4 s or more; the slider with GO still
   holds one; letting the slider go still straightens the car inside a
   second; nothing spins. Known answer: the pedals before (BRAKE_DRIVES
   0) hold it under 2.5 s (1.2 to 1.9).

   node game/test/slide/hold.js [--json review/slide/hold.json] */
import fs from 'node:fs';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';
import { TUNE, FIRST, NEWPLAY } from '../../src/tune.js';
import { carTune } from '../../src/garage/roster.js';
import { layer, roundTwoLayer } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';

const DEG = 180 / Math.PI;
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const FULL = { power: 3, grip: 3, steer: 3 };
/* the slider: a thumb at a place x along it (0..1 of its half) gives x^CURVE of lock (input/pads.js) */
const slider = x => Math.sign(x) * Math.pow(Math.abs(x), 1.6);

export function tunes(extra) {
  const base = carTune('driftbuild', FULL);
  const t = {
    'loan, as shipped': loanTune(layer(layer(base, FIRST), NEWPLAY.PADS), NEWPLAY.LOAN, true),
    'loan, before round 2 (no FIRST)': loanTune(layer(base, NEWPLAY.PADS), NEWPLAY.LOAN, true),
    'drift build bought, as shipped': layer(roundTwoLayer(base, 'driftbuild'), NEWPLAY.PADS),
    'hatch bought, as shipped': layer(roundTwoLayer(carTune('hatch', null), 'hatch'), NEWPLAY.PADS),
    'starter, as shipped': layer(layer(carTune('starter', null), FIRST), NEWPLAY.PADS),
  };
  return Object.assign(t, extra || {});
}

/* each thumb: what it does after the kick (steer as a slider place, GO, BRAKE) */
export const THUMBS = {
  'slider held right over, GO':      { x: 1,    go: 1, hb: 0 },
  'slider held half over, GO':       { x: 0.5,  go: 1, hb: 0 },
  'slider held right over, no GO':   { x: 1,    go: 0, hb: 0 },
  'slider held over, BRAKE held':    { x: 1,    go: 0, hb: 1 },
  'slider half over, BRAKE held':    { x: 0.5,  go: 0, hb: 1 },
  'slider over, BRAKE and GO held':  { x: 1,    go: 1, hb: 1 },
  'slider let go, GO':               { x: 0,    go: 1, hb: 0 },
  'countersteer a little, GO':       { x: -0.4, go: 1, hb: 0 },
  'countersteer full, GO':           { x: -1,   go: 1, hb: 0 },
};

export function hold(tune, thumb, opts) {
  const o = Object.assign({ speed: 25, kick: 0.3, secs: 6, liveSpeed: 10 }, opts || {});
  const s = createVehicle(0, 0, 0, tune);
  for (let i = 0; i < 120 * 30 && s.speed < o.speed; i++) stepVehicle(s, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, STEP);
  const v0 = s.speed, p0 = Math.atan2(-s.wvx, -s.wvz);
  /* the kick: slider over (right), BRAKE pressed, GO let go (one thumb on the pedals) */
  const kickN = Math.round(o.kick / STEP), N = Math.round(o.secs / STEP);
  let pathAt2 = null, live = 0, liveEnded = false, drift = 0, ended = null, maxB = 0, sumB = 0, nB = 0, spun = false, minV = 1e9, turned = 0, y0 = s.yaw;
  for (let i = 0; i < kickN + N; i++) {
    const k = i < kickN;
    const inp = k ? { steer: 1, throttle: 0, brake: 0, handbrake: 1 } : { steer: slider(thumb.x), throttle: thumb.go, brake: 0, handbrake: thumb.hb };
    stepVehicle(s, inp, STEP);
    const b = Math.abs(s.slip) * DEG;
    if (!k) {
      if (!liveEnded && s.drifting && s.speed > o.liveSpeed && Math.abs(s.slip) * DEG > 10) live += STEP; else if (i - kickN > 30) liveEnded = true;
      if (s.drifting && ended === null) drift += STEP;
      else if (!s.drifting && ended === null) ended = (i - kickN) * STEP;
      if (ended === null) { maxB = Math.max(maxB, b); sumB += b; nB++; }
      if (b > 80) spun = true;
      minV = Math.min(minV, s.speed);
      if (i - kickN === Math.round(2 / STEP)) pathAt2 = Math.abs(Math.atan2(-s.wvx, -s.wvz) - p0) * DEG;
    }
  }
  turned = Math.abs(s.yaw - y0) * DEG;
  const path = Math.abs(wrapA(Math.atan2(-s.wvx, -s.wvz) - p0)) * DEG;
  return { v0: +v0.toFixed(1), live: +live.toFixed(2), held: +(ended === null ? o.secs : ended).toFixed(2), angle: nB ? +(sumB / nB).toFixed(1) : 0, maxAngle: +maxB.toFixed(1), spun, endSpeed: +s.speed.toFixed(1), minSpeed: +minV.toFixed(1), turned: +turned.toFixed(0), pathAt2: pathAt2 === null ? null : +pathAt2.toFixed(0) };
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  const args = process.argv.slice(2), out = { table: {}, bars: [] };
  let fails = 0;
  const say = (ok, text) => { if (!ok) fails++; out.bars.push((ok ? 'PASS ' : 'FAIL ') + text); console.log((ok ? 'PASS ' : 'FAIL ') + text); };
  const T = tunes();
  for (const [name, t] of Object.entries(T)) {
    out.table[name] = {};
    console.log('\n' + name);
    for (const sp of [20, 30]) for (const [tn, th] of Object.entries(THUMBS)) {
      const r = hold(t, th, { speed: sp });
      out.table[name][sp + ' ' + tn] = r;
      console.log('  ' + (sp + ' m/s').padEnd(7) + tn.padEnd(32) + 'a slide (over 10 m/s, 10 degrees) ' + String(r.live).padStart(5) + ' s, drift held ' + String(r.held).padStart(5) + ' s, angle ' + String(r.angle).padStart(5) + (r.spun ? ' SPUN' : '') + ', speed ' + r.v0 + ' -> ' + r.endSpeed);
    }
  }
  console.log('');
  /* the bars, on the slider and the pedals as they ship: the cars a touch player drives */
  const shipped = Object.keys(T).filter(n => /as shipped/.test(n));
  const worst = (thumb) => Math.min(...shipped.flatMap(n => [20, 30].map(sp => out.table[n][sp + ' ' + thumb].live)));
  say(worst('slider held over, BRAKE held') >= 2.5, 'BRAKE held with the slider all the way over holds a slide (over 10 m/s, past 10 degrees) for 2.5 s or more in every car as shipped, at 20 and 30 m/s, as the car slows: worst ' + worst('slider held over, BRAKE held') + ' s');
  say(worst('slider half over, BRAKE held') >= 4, 'and with the slider half over, 4 s or more: worst ' + worst('slider half over, BRAKE held') + ' s');
  say(worst('slider held half over, GO') >= 5, 'the slider held over with GO still holds it: worst ' + worst('slider held half over, GO') + ' s');
  const letgo = Math.max(...shipped.flatMap(n => [20, 30].map(sp => out.table[n][sp + ' slider let go, GO'].held)));
  say(letgo < 1, 'letting the slider go with GO still straightens the car in under a second: slowest ' + letgo + ' s');
  const spun = shipped.filter(n => Object.values(out.table[n]).some(r => r.spun));
  say(!spun.length, 'nothing spins (' + (spun.join(', ') || 'none') + ')');
  /* known answer: the pedals without BRAKE_DRIVES, as they were */
  const base = carTune('driftbuild', FULL), old = loanTune(layer(layer(layer(base, FIRST), NEWPLAY.PADS), { VEHICLE: { BRAKE_DRIVES: 0 } }), NEWPLAY.LOAN, true);
  const ka = Math.max(...[20, 30].map(sp => hold(old, THUMBS['slider held over, BRAKE held'], { speed: sp }).live));
  say(ka < 2.5, 'known answer: the loan with BRAKE_DRIVES 0 (the pedals before) holds that slide ' + ka + ' s at most: ' + (ka < 2 ? 'CAUGHT' : 'MISSED'));
  /* after a review (5 December 2026): a slide that ends at a standstill must not leave BRAKE driving.
     GO 2 s, BRAKE with the slider over 0.75 s, BRAKE alone to a stop, nothing 0.5 s, then BRAKE with
     the slider at 0.6 for 2 s: the car must not drive forward (the world then reverses it). And a
     slide held on BRAKE must come to rest, not circle for ever. Known answer: the gate taken off. */
  const stopped = (t) => {
    const c = createVehicle(0, 0, 0, t), I = (st, th, hb, n) => { for (let i = 0; i < n; i++) stepVehicle(c, { steer: st, throttle: th, brake: 0, handbrake: hb }, STEP); };
    I(0, 1, 0, 240); I(1, 0, 1, 90); let k = 0; while (c.speed > 0.05 && k++ < 2400) I(0, 0, 1, 1); I(0, 0, 0, 60);
    let most = 0; for (let i = 0; i < 240; i++) { I(slider(0.6), 0, 1, 1); most = Math.max(most, -Math.sin(c.yaw) * c.wvx - Math.cos(c.yaw) * c.wvz); }
    const d = createVehicle(0, 0, 0, t); for (let i = 0; i < 120 * 30 && d.speed < 27; i++) stepVehicle(d, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, STEP);
    for (let i = 0; i < 120 * 18; i++) stepVehicle(d, { steer: 1, throttle: 0, brake: 0, handbrake: 1 }, STEP);
    return { forward: +most.toFixed(2), rest: +d.speed.toFixed(2) };
  };
  const st = shipped.map(n => [n, stopped(T[n])]);
  say(st.every(([, r]) => r.forward < 1), 'after a slide that stopped, BRAKE with the slider drives no car forward (most ' + Math.max(...st.map(([, r]) => r.forward)) + ' m/s)');
  /* held on BRAKE with full steer, every car settles into a slow donut (about 4 m/s; 2.6 on TUNE itself), as before BRAKE_DRIVES: it must settle within 1 m/s of that (the gate taken off, the loan circled 1.4 faster) */
  const st0 = shipped.map(n => stopped(layer(T[n], { VEHICLE: { BRAKE_DRIVES: 0 } })));
  say(st.every(([, r], i) => r.rest <= st0[i].rest + 1), 'a slide held on BRAKE settles to the donut it did before BRAKE drove (' + st.map(([n, r], i) => r.rest + ' against ' + st0[i].rest).join(', ') + ' m/s)');
  const ungated = loanTune(layer(layer(layer(base, FIRST), NEWPLAY.PADS), { ASSIST: { DRIFT_MIN_SPEED: -1 } }), NEWPLAY.LOAN, true), ug = stopped(ungated);
  say(ug.forward >= 1, 'known answer: the gate taken off (DRIFT_MIN_SPEED below 0) drives forward ' + ug.forward + ' m/s: ' + (ug.forward >= 1 ? 'CAUGHT' : 'MISSED'));
  console.log(fails ? fails + ' failed' : 'all passed');
  if (args.includes('--json')) fs.writeFileSync(args[args.indexOf('--json') + 1], JSON.stringify(out, null, 1));
  process.exit(fails ? 1 : 0);
}
