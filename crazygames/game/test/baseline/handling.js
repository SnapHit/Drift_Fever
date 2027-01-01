/* THE DRIVING BASELINE (6 December 2026, by the author's word after he
   played it: "the drifting problem is solved - it plays brilliantly and
   feels like balanced drifting now. So let's lock that in as the new
   baseline for the driving engine and dynamics"). In Node: every car as
   a player drives it (round 2's handling, the career's pace, the slider
   and pedals' profile on touch, Easy on keys, the park's loan), built
   exactly as physics/profile.js and park/loan.js build it, with the
   slider's own numbers (input/pads.js PADS) and TUNE.CONTROLS, written
   out number by number and compared with the snapshot committed in
   baseline.json. Any difference fails, and is printed name by name.

   A change to the driving is a decision, not a side effect: make it on
   purpose, measure it, have the author play it, then write the snapshot
   again with --write in the same commit and say why in CLAUDE.md.
   Known answer: --try '{"VEHICLE":{"TURN_LIFT":0.85}}' (this morning's
   number) is caught.

   node game/test/baseline/handling.js [--write] [--try JSON] */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TUNE, FIRST, NEWPLAY, CARS2, TURN } from '../../src/tune.js';
import { carTune } from '../../src/garage/roster.js';
import { layer, roundTwoLayer, turnLayer } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';
import { PADS } from '../../src/input/pads.js';
import { createVehicle, stepVehicle, STEP } from '../../src/physics/vehicle.js';

const here = path.dirname(fileURLToPath(import.meta.url)), FILE = path.join(here, 'baseline.json');
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const TRY = arg('--try') ? JSON.parse(arg('--try')) : null;
const pace = t => loanTune(t, { FAST: FIRST.PACE }, true);
const pads = t => layer(t, NEWPLAY.PADS);
/* since 7 December 2026, by the author's word, the turn (src/turn.js) is the shipped driving: its grip over every car here, its cruise in the snapshot */
const tried = t => { t = turnLayer(t); return TRY ? layer(t, TRY) : t; };
const FULL = { power: 3, grip: 3, steer: 3 };
const paid = (id, up) => pace(roundTwoLayer(carTune(id, up || null), id));
const CARS = {};
for (const [id, up, tag] of [['starter', null, ''], ['hatch', null, ''], ['tourer', null, ''], ['fastback', null, ''], ['driftbuild', null, ''], ['driftbuild', FULL, ' full'], ['tourer', FULL, ' full']]) {
  const base = id === 'starter' ? () => pace(layer(carTune('starter', up), FIRST)) : () => paid(id, up);
  CARS[id + tag + ' touch'] = () => tried(pads(base()));
  CARS[id + tag + ' keys'] = () => tried(pads(base()));   // since 6 December 2026, evening, the keyboard drives on the pedals' profile, W as GO (src/newplay.js KEYS_PEDALS)
}
CARS['park loan touch'] = () => tried(loanTune(pads(layer(carTune(NEWPLAY.LOAN.car, NEWPLAY.LOAN.up), FIRST)), NEWPLAY.LOAN, true));
CARS['park loan keys'] = () => tried(loanTune(pads(layer(carTune(NEWPLAY.LOAN.car, NEWPLAY.LOAN.up), FIRST)), NEWPLAY.LOAN, true));

const flat = (o, pre, out) => { for (const k in (o || {})) { const v = o[k];   // for...in: a layered tune inherits what it does not set (physics/profile.js)
  if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '.', out); else if (typeof v !== 'function') out[pre + k] = Array.isArray(v) ? JSON.stringify(v) : v; } return out; };
const snap = { revisions: { first: FIRST.rev, cars2: CARS2.REV, pads: NEWPLAY.PADS.rev, turn: TURN.rev }, slider: flat(PADS, '', {}), controls: flat(TUNE.CONTROLS, '', {}), turn: flat({ CRUISE: TURN.CRUISE }, '', {}), cars: {} };
/* and the physics itself, not only its numbers: each car driven by one fixed script on a flat plane (3 s on the throttle, a slide on the
   handbrake with full lock, a catch the other way, the handbrake alone to a stop), its state written every half second to 3 places */
const SCRIPT = t => t < 3 ? { steer: 0, throttle: 1, brake: 0, handbrake: 0 } : t < 4.5 ? { steer: 1, throttle: 1, brake: 0, handbrake: 1 } : t < 5.5 ? { steer: -0.5, throttle: 1, brake: 0, handbrake: 1 } : t < 6.5 ? { steer: 0.3, throttle: 1, brake: 0, handbrake: 0 } : { steer: 0, throttle: 0, brake: 0, handbrake: 1 };
/* the held slide let go (1 January 2027, TURN's HOLD_LET, by the author's word): BRAKE held all through, full steer right, then left, then right again, then hands off with the throttle on */
const SWING = t => t < 3 ? { steer: 0, throttle: 1, brake: 0, handbrake: 0 } : t < 4.2 ? { steer: 1, throttle: 1, brake: 0, handbrake: 1 } : t < 5.4 ? { steer: -1, throttle: 1, brake: 0, handbrake: 1 } : t < 6.6 ? { steer: 1, throttle: 1, brake: 0, handbrake: 1 } : { steer: 0, throttle: 1, brake: 0, handbrake: 0 };
function drive(tune, script) {
  const s = createVehicle(0, 0, 0, tune), out = [], every = Math.round(0.5 / STEP);
  for (let i = 1; i <= Math.round(8 / STEP); i++) { stepVehicle(s, script(i * STEP), STEP); if (i % every === 0) out.push([s.x, s.z, s.yaw, s.speed].map(v => +v.toFixed(3)).join(' ') + (s.drifting ? ' D' : '')); }
  return out;
}
for (const [name, mk] of Object.entries(CARS)) { const t = mk(); snap.cars[name] = flat({ VEHICLE: t.VEHICLE, ASSIST: t.ASSIST }, '', {}); snap.cars[name]['drive'] = JSON.stringify(drive(t, SCRIPT)); snap.cars[name]['swing'] = JSON.stringify(drive(t, SWING)); }

if (process.argv.includes('--write')) { fs.writeFileSync(FILE, JSON.stringify(snap, null, 1) + '\n'); console.log('wrote ' + FILE + ': ' + Object.keys(snap.cars).length + ' cars'); process.exit(0); }
const was = JSON.parse(fs.readFileSync(FILE, 'utf8')), diffs = [];
const cmp = (a, b, where) => { for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) if (JSON.stringify(a && a[k]) !== JSON.stringify(b && b[k])) diffs.push(where + k + ': ' + JSON.stringify(a && a[k]) + ' -> ' + JSON.stringify(b && b[k])); };
cmp(was.revisions, snap.revisions, 'revision ');
cmp(was.slider, snap.slider, 'slider ');
cmp(was.controls, snap.controls, 'controls ');
cmp(was.turn, snap.turn, 'turn ');
for (const name of new Set([...Object.keys(was.cars), ...Object.keys(snap.cars)])) cmp(was.cars[name], snap.cars[name], name + ' ');
if (diffs.length) { console.log(diffs.slice(0, 40).join('\n') + (diffs.length > 40 ? '\n... ' + (diffs.length - 40) + ' more' : '')); console.log('FAIL the driving differs from the baseline in ' + diffs.length + ' numbers' + (TRY ? ' (known answer: CAUGHT)' : '')); process.exit(1); }
console.log('PASS the driving is the baseline of 7 December 2026 (the turn), with the held slide let go since 1 January 2027: ' + Object.keys(snap.cars).length + ' cars, every number the same' + (TRY ? ' (known answer: MISSED)' : ''));
