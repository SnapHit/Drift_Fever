/* MEASURE 1, MONOTONIC STEERING (briefs/HELD-TURN.md): more steer never
   asks for less front angle. For each paid car (plain and fully
   upgraded) on the variant, on Easy and on the slider's profile, and the
   starter as it ships, at 5, 15, 30 and 45 m/s, on grip and in a slide,
   at hold times (the held turn's clock, s.heldT, and the scrub's
   s.holdT) 0 to 1 s:
     at a moment  the car in that state stepped once with each input
                  from 0 to 1 (and 0 to -1), the angle the steering asks
                  for read (s.asked, the target before the slew and the
                  assist): it never falls as the input rises.
     over a hold  on grip, each input held from rest for 1 s with the
                  speed pinned (the car put back on its line at that
                  speed each step, so only the input differs), the angle
                  asked at every step: never less for more input at the
                  same moment of the hold.
   Known answer: the first attempt's proposal (the lock cap on a whole
   press only, part steer keeping the car's own lock): a whole press is
   asked through the shipped round 2 handling (the cap), a part steer
   through the same handling with the cap taken out (HOLD_GRIP 0), the
   same vehicle code. It must fail.

   node game/test/held/monotonic.js [--variant v]   writes review/held/monotonic-<variant>.json */
import path from 'node:path';
import * as C from '../cars2/lib.js';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';
import { layer } from '../../src/physics/profile.js';
import { variantFor } from './variants.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const VARIANT = arg('--variant', 'shipped');
export const MONO = { SPEEDS: [5, 15, 30, 45], HOLDS: Array.from({ length: 21 }, (_, i) => i * 0.05), INPUTS: Array.from({ length: 101 }, (_, i) => i / 100), SLIDE_DEG: 30, HOLD_S: 1, EPS: 1e-12 };
const DEG = Math.PI / 180;

/* a car at speed v heading -z, on grip or in a slide of SLIDE_DEG, with the clocks at h */
function state(tune, v, slide, h) {
  const s = createVehicle(0, 0, 0, tune);
  const b = slide ? MONO.SLIDE_DEG * DEG : 0;
  /* travel at slip b: the car points right of its travel by b (vehicle.js: beta > 0) */
  const psi = -b;
  s.wvx = -Math.sin(psi) * v; s.wvz = -Math.cos(psi) * v;
  s.speed = v; s.drifting = slide ? 1 : 0; s.slip = b; s.prevBeta = b;
  s.heldT = h; s.holdT = h;
  return s;
}
/* the angle asked by input u from that state, one step */
function askedAt(tune, v, slide, h, u) {
  const s = state(tune, v, slide, h);
  stepVehicle(s, { steer: u, throttle: 1, brake: 0, handbrake: 0 }, STEP);
  return s.asked;
}
/* asked at each step of a hold of u from rest, the speed pinned on grip */
function askedHold(tune, v, u) {
  const s = state(tune, v, false, 0), out = [];
  for (let i = 0; i < Math.round(MONO.HOLD_S / STEP); i++) {
    stepVehicle(s, { steer: u, throttle: 1, brake: 0, handbrake: 0 }, STEP);
    out.push(s.asked);
    s.x = 0; s.z = 0; s.yaw = 0; s.r = 0; s.wvx = 0; s.wvz = -v; s.drifting = 0; s.prevBeta = 0;
  }
  return out;
}
/* the worst fall of the angle as the input rises: 0 when it never falls */
function fall(angles) { let worst = 0, at = -1; for (let i = 1; i < angles.length; i++) { const d = Math.abs(angles[i - 1]) - Math.abs(angles[i]); if (d > worst + MONO.EPS) { worst = d; at = i; } } return { worst, at }; }

export function check(askFor) {
  const rows = [];
  let worst = { fall: 0 };
  for (const v of MONO.SPEEDS) for (const slide of [false, true]) for (const h of MONO.HOLDS) for (const sign of [1, -1]) {
    const angles = MONO.INPUTS.map(u => askFor.at(v, slide, h, sign * u));
    const f = fall(angles);
    /* the sign: never against the input */
    const wrong = angles.some((a, i) => MONO.INPUTS[i] > 0 && a * sign > MONO.EPS);
    rows.push({ v, slide, h, sign, fall: f.worst, at: f.worst ? MONO.INPUTS[f.at] : null, wrong });
    if (f.worst > worst.fall) worst = { fall: f.worst, v, slide, h, sign, input: MONO.INPUTS[f.at], before: angles[f.at - 1] / DEG, after: angles[f.at] / DEG };
  }
  /* over a hold, on grip */
  let holdWorst = { fall: 0 };
  for (const v of MONO.SPEEDS) {
    const series = MONO.INPUTS.filter((_, i) => i % 5 === 0).map(u => ({ u, a: askFor.hold(v, u) }));
    for (let k = 0; k < series[0].a.length; k++) {
      const f = fall(series.map(x => x.a[k]));
      if (f.worst > holdWorst.fall) holdWorst = { fall: f.worst, v, t: +(k * STEP).toFixed(3), input: series[f.at].u, before: series[f.at - 1].a[k] / DEG, after: series[f.at].a[k] / DEG };
    }
  }
  return { rows: rows.filter(r => r.fall > 0 || r.wrong), worst, holdWorst, pass: worst.fall === 0 && holdWorst.fall === 0 && !rows.some(r => r.wrong) };
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  const out = { variant: VARIANT, mono: MONO, results: {} };
  const fmt = w => w.fall ? 'falls ' + (w.fall / DEG).toFixed(2) + ' deg at ' + w.v + ' m/s' + (w.slide !== undefined ? (w.slide ? ' in a slide' : ' on grip') + ' hold ' + w.h + ' s' : ' at ' + w.t + ' s of the hold') + ', input ' + w.input + ' (' + w.before.toFixed(2) + ' to ' + w.after.toFixed(2) + ' deg)' : 'never falls';
  for (const cfg of C.CONFIGS) for (const h of ['new', 'pads']) {
    const tune = cfg.car === 'starter' ? C.tuneOf('starter', null, h) : C.tuneOf(cfg.car, cfg.up, h, variantFor(VARIANT, cfg.car));
    const r = check({ at: (v, slide, hh, u) => askedAt(tune, v, slide, hh, u), hold: (v, u) => askedHold(tune, v, u) });
    out.results[cfg.label + ' ' + h] = r;
    C.say(r.pass, 'monotonic ' + (cfg.label + ' ' + (h === 'new' ? 'Easy' : 'slider')).padEnd(24) + 'at a moment: ' + fmt(r.worst) + '; over a hold: ' + fmt(r.holdWorst));
  }
  /* the known answer: the proposal, the cap on a whole press only */
  const known = {};
  for (const cfg of C.CONFIGS.filter(c => c.car !== 'starter')) {
    const capped = C.tuneOf(cfg.car, cfg.up, 'new', variantFor('first', cfg.car)), own = layer(capped, { VEHICLE: { HOLD_GRIP: 0 } });
    const pick = u => (Math.abs(u) >= 1 ? capped : own);
    const r = check({ at: (v, slide, hh, u) => askedAt(pick(u), v, slide, hh, u), hold: (v, u) => askedHold(pick(u), v, u) });
    known[cfg.label] = { worst: r.worst, holdWorst: r.holdWorst, pass: r.pass };
    C.say(!r.pass, 'known answer, the cap on a whole press only, ' + cfg.label.padEnd(16) + 'caught: ' + fmt(r.worst));
  }
  out.known = known;
  C.writeJson(path.join(C.root, 'review', 'held', 'monotonic-' + VARIANT + '.json'), out);
  console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
  process.exit(C.failed() ? 1 : 0);
}
