/* WHAT A TURN COSTS IN SPEED (6 December 2026, after the author: "the
   car slows down significantly when I turn it. It shouldn't do that -
   it should only slow when I hit brake. It was especially pronounced on
   portrait on mobile. I was using the hatchback"). In Node, on a flat
   plane: each car as a touch player drives it in the career (round 2's
   handling, the career's pace, the slider and pedals), brought to a
   speed on GO, then the slider held at a place with GO held and BRAKE
   never touched, for 3 s. The speed it keeps against the same car held
   straight, whether it slid, the circle it turned.
   Bar: with GO held and no BRAKE, a turn on grip never takes the car
   more than 1.5 m/s under the speed it turned in at, at any moment of
   the 3 s, at every place on the slider and every start speed (the
   tyres' own drag in a turn is physics, a few per cent; an assist that
   bleeds speed is not). Whether it gathers speed as the straight does
   is reported, not barred: at full lock the drive eases off
   (TURN_LIFT) so a held turn holds its speed and its circle.
   Known answer: as shipped on 13693e6 (HOLD_SCRUB 32, PART_FROM 0.3,
   TURN_LIFT 0.85) the hatch from 40 m/s with the slider half over ends
   near 19 m/s, failed.

   node game/test/turn/speed.js [--extra '{"VEHICLE":{...}}'] [--json out.json] */
import fs from 'node:fs';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';
import { FIRST, NEWPLAY } from '../../src/tune.js';
import { carTune } from '../../src/garage/roster.js';
import { layer, roundTwoLayer } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const EXTRA = arg('--extra') ? JSON.parse(arg('--extra')) : null;
const DEG = 180 / Math.PI;
const slider = x => Math.sign(x) * Math.pow(Math.abs(x), 1.6);   // input/pads.js: a thumb at x of the slider's half gives x^1.6 of lock
const pace = t => loanTune(t, { FAST: FIRST.PACE }, true);
const pads = t => { const p = layer(t, NEWPLAY.PADS); return EXTRA ? layer(p, EXTRA) : p; };
const FULL = { power: 3, grip: 3, steer: 3 };

export const CARS = {
  'starter (career)': () => pads(pace(layer(carTune('starter', null), FIRST))),
  'hatch (career)': () => pads(pace(roundTwoLayer(carTune('hatch', null), 'hatch'))),
  'tourer (career)': () => pads(pace(roundTwoLayer(carTune('tourer', null), 'tourer'))),
  'fastback (career)': () => pads(pace(roundTwoLayer(carTune('fastback', null), 'fastback'))),
  'drift build full (career)': () => pads(pace(roundTwoLayer(carTune('driftbuild', FULL), 'driftbuild'))),
  'park loan': () => loanTune(pads(layer(carTune('driftbuild', FULL), FIRST)), NEWPLAY.LOAN, true),
};

export function turn(tune, v0, x, secs) {
  const s = createVehicle(0, 0, 0, tune);
  for (let i = 0; i < 120 * 40 && s.speed < v0; i++) stepVehicle(s, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, STEP);
  const y0 = s.yaw, at = [];
  let slid = 0, min = s.speed;
  const N = Math.round(secs / STEP);
  for (let i = 1; i <= N; i++) {
    stepVehicle(s, { steer: slider(x), throttle: 1, brake: 0, handbrake: 0 }, STEP);
    if (s.drifting) slid += STEP;
    min = Math.min(min, s.speed);
    if (i % Math.round(1 / STEP) === 0) at.push(+s.speed.toFixed(1));
  }
  return { start: +v0.toFixed(1), at, end: s.speed, turned: Math.abs(s.yaw - y0) * DEG, slid: +slid.toFixed(2), min };
}

const worst0 = () => { let w = null; for (const [n, o] of Object.entries(out)) for (const [k, r] of Object.entries(o)) if (!r.slid && (!w || r.lost > w.lost)) w = { car: n, at: k, lost: +r.lost.toFixed(2) }; return w ? JSON.stringify(w) : ''; };
const out = {}, PLACES = [0.3, 0.5, 0.75, 1], SPEEDS = [20, 30, 40], SECS = 3;
let fails = 0, worst = null;
for (const [name, mk] of Object.entries(CARS)) {
  const t = mk();
  out[name] = {};
  for (const v of SPEEDS) {
    const straight = turn(t, v, 0, SECS);
    const row = [];
    for (const x of PLACES) {
      const r = turn(t, v, x, SECS), lost = r.start - r.min;
      row.push(x + ': ' + r.at.join('>') + (r.slid ? ' slid ' + r.slid + 's' : '') + ' (' + Math.round(r.turned) + ' deg)');
      out[name][v + '@' + x] = { ...r, straight: straight.end, lost, underStraight: straight.end - r.end };
      if (!r.slid && lost > 1.5) { fails++; if (!worst || lost > worst.lost) worst = { name, v, x, lost: +lost.toFixed(2), min: +r.min.toFixed(1) }; }
    }
    console.log(name.padEnd(26) + ' from ' + v + ' m/s, straight ends ' + straight.end.toFixed(1) + ' | ' + row.join(' | '));
  }
}
console.log(fails ? 'FAIL ' + fails + ' grip turns of ' + Object.keys(CARS).length * SPEEDS.length * PLACES.length + ' fall more than 1.5 m/s under their start; worst ' + JSON.stringify(worst) : 'PASS every grip turn on GO stays within 1.5 m/s of its start speed or above' + (worst0() ? '; most lost ' + worst0() : ''));
if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out, null, 1));
process.exit(fails ? 1 : 0);
