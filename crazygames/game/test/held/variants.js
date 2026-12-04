/* THE HELD TURN'S VARIANTS (briefs/HELD-TURN.md): the handlings this
   round's probes compare, each a set of numbers layered over a paid car
   on round 2's handling (lib.js tuneOf's extra, physics/profile.js
   layer), so that a variant is measured exactly as it would ship in
   CARS2.CAR. 'shipped' is CARS2.CAR as it stands in tune.js (nothing
   over it). The first attempt's handling is 'first' (FIRST and the
   carve 0.9, the held turn and the kick as round 2 has them), the
   expert measure's known answer.

   ablations, to find what costs the expert:
     nocap    no lock cap on grip (HOLD_GRIP 0: also no HOLD_RATE)
     nokick   no kick (KICK_STEER 0)
     noscrub  no held turn's scrub (HOLD_SCRUB 0)
     noheld   no cap and no kick (the first attempt's proposal 1 test) */
import { CARS2 } from '../../src/tune.js';

const carve = { ASSIST: { DRIFT_CARVE: 0.9 } };
/* this round's numbers at 0: the first attempt's handling, whatever CARS2.CAR now says */
const none = { VEHICLE: { HELD_FROM: 0, HELD_FULL: 0, HELD_EASE: 0 }, ASSIST: { KICK_PRESSED: 0 } };
const scrub = { VEHICLE: { HELD_SCRUB: 1 } };
const clock = (from, full, ease) => ({ VEHICLE: { HELD_FROM: from, HELD_FULL: full, HELD_EASE: ease } });
const kickp = { ASSIST: { KICK_PRESSED: 1 } };
const merge = (...xs) => { const o = { VEHICLE: {}, ASSIST: {}, SCALE: {} }; for (const x of xs) for (const k of ['VEHICLE', 'ASSIST', 'SCALE']) Object.assign(o[k], (x && x[k]) || {}); return o; };

export const VARIANTS = {
  shipped: null,
  first:   merge(carve, none),
  nocap:   merge(carve, none, { VEHICLE: { HOLD_GRIP: 0 } }),
  nokick:  merge(carve, none, { ASSIST: { KICK_STEER: 0 } }),
  noscrub: merge(carve, none, { VEHICLE: { HOLD_SCRUB: 0 } }),
  noheld:  merge(carve, none, { VEHICLE: { HOLD_GRIP: 0 }, ASSIST: { KICK_STEER: 0 } }),
  /* candidates */
  kickp:   merge(carve, none, kickp),
  c15:     merge(carve, none, clock(0.15, 0.45, 2)),
  c15k:    merge(carve, none, clock(0.15, 0.45, 2), kickp),
  c30k:    merge(carve, none, clock(0.3, 0.6, 2), kickp),
  c05k:    merge(carve, none, clock(0.05, 0.3, 2), kickp),
  c05kg12: merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { HOLD_GRIP: 1.2 } }),
  c05knc:  merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { HOLD_GRIP: 0 } }),
  c05kg10: merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { HOLD_GRIP: 1.0 } }),
  c05kg11: merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { HOLD_GRIP: 1.1 } }),
  c00k:    merge(carve, none, clock(0, 0.3, 2), kickp),
  c05ke1:  merge(carve, none, clock(0.05, 0.3, 1), kickp),
  c05kw2:  merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { WALL_TURN: 2 } }),
  c05kw15: merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { WALL_TURN: 1.5 } }),
  c05kk6:  merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { WALL_KIND: 0.6 } }),
  c05kn20: merge(carve, none, clock(0.05, 0.3, 2), kickp, { VEHICLE: { WALL_NOSE: 20 } }),
  c15ks:   merge(carve, none, clock(0.15, 0.45, 2), kickp, scrub),   // tried with HELD_SCRUB (a full steer's scrub waiting for the cap to close), since taken out of vehicle.js: worse against Sarrow
};
/* a variant's layer for one car: null is CARS2.CAR's own (tuneOf already layers it, through roundTwoTune) */
export function variantFor(name, car) {
  if (!(name in VARIANTS)) throw new Error('no variant ' + name);
  const v = VARIANTS[name];
  return v ? merge(v) : null;
}
export { merge, CARS2 };
