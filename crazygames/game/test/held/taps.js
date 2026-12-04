/* ROUND 2'S GENTLE TAPS, KEPT? (briefs/HELD-TURN.md: "mind round 2's
   gentle taps"). first/newcomer.js's open loop in Node, for each paid
   car plain and fully upgraded on main's handling ('old'), the first
   attempt's ('first') and a variant, and the starter as it ships: on a
   flat plane, the car brought up to 14, 20, 25 and 30 m/s on the
   throttle alone, then a full steer for 50, 100, 200 and 400 ms and let
   go: how far the heading has turned 1.5 s after the tap began. Also a
   full steer held for 6 s: the speed and the circle it settles at.

   node game/test/held/taps.js --variant v   writes review/held/taps-<variant>.json */
import path from 'node:path';
import * as C from '../cars2/lib.js';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';
import { variantFor } from './variants.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const VARIANT = arg('--variant', 'shipped');
export const TAPS = { SPEEDS: [14, 20, 25, 30], MS: [50, 100, 200, 400], AFTER: 1.5, HOLD_S: 6 };
const DEG = 180 / Math.PI;

export function taps(tune) {
  const up = v => { const s = createVehicle(0, 0, 0, tune); for (let i = 0; i < 120 * 40 && s.speed < v; i++) stepVehicle(s, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, STEP); return s; };
  const out = { taps: {}, holds: {} };
  for (const v of TAPS.SPEEDS) for (const ms of TAPS.MS) {
    const s = up(v), y0 = s.yaw, n = Math.round(ms / 1000 / STEP);
    for (let i = 0; i < Math.round(TAPS.AFTER / STEP); i++) stepVehicle(s, { steer: i < n ? 1 : 0, throttle: 1, brake: 0, handbrake: 0 }, STEP);
    out.taps[v + ' ' + ms] = +(Math.abs(s.yaw - y0) * DEG).toFixed(1);
  }
  for (const v of TAPS.SPEEDS) {
    const s = up(v); let sumR = 0, sumV = 0, k = 0;
    const N = Math.round(TAPS.HOLD_S / STEP);
    for (let i = 0; i < N; i++) { stepVehicle(s, { steer: 1, throttle: 1, brake: 0, handbrake: 0 }, STEP); if (i > N - 120) { sumR += Math.abs(s.r); sumV += s.speed; k++; } }
    out.holds[v] = { settles: +(sumV / k).toFixed(1), radius: +((sumV / k) / (sumR / k)).toFixed(1) };
  }
  return out;
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  const out = { variant: VARIANT, taps: TAPS, results: {} };
  for (const cfg of C.CONFIGS) {
    const sides = cfg.car === 'starter' ? { shipped: C.tuneOf('starter', null, 'new') } : { old: C.tuneOf(cfg.car, cfg.up, 'old'), first: C.tuneOf(cfg.car, cfg.up, 'new', variantFor('first', cfg.car)), [VARIANT]: C.tuneOf(cfg.car, cfg.up, 'new', variantFor(VARIANT, cfg.car)) };
    out.results[cfg.label] = {};
    for (const [k, t] of Object.entries(sides)) {
      const r = taps(t);
      out.results[cfg.label][k] = r;
      console.log(cfg.label.padEnd(16) + k.padEnd(8) + 'taps (deg; 100 ms and 200 ms at 14, 20, 25, 30 m/s) ' + TAPS.SPEEDS.map(v => r.taps[v + ' 100'] + '/' + r.taps[v + ' 200']).join('  ') + '   held at 30 m/s: ' + r.holds[30].settles + ' m/s on ' + r.holds[30].radius + ' m');
    }
  }
  C.writeJson(path.join(C.root, 'review', 'held', 'taps-' + VARIANT + '.json'), out);
}
