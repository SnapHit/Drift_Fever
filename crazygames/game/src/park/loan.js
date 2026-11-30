/* THE LOAN, FASTER (briefs/PARK-2.md priority 2, with the park twice
   the size: the default since 30 November 2026, ?park=1 for the loan
   before it). The park's loan (NEWPLAY.LOAN in tune.js)
   drives as handlingFor builds it (physics/profile.js: the drift build
   with every upgrade, round 2's handling over it, and the pedals'
   profile on the slider), and then NEWPLAY.LOAN.FAST over that, the way
   a profile is layered: objects whose prototypes are the handling's
   own, with the new numbers as own properties, SCALE multiplying the
   handling's own. So only the lent car changes: a drift build bought in
   the garage, every other car, every rival and TUNE are untouched, and
   nothing here ever reaches a save or a ghost (the park keeps none). */
import { TUNE } from '../tune.js';
import { PARK_TWO } from './layout.js';

/* base: the pair handlingFor returned (null is TUNE itself); loan: the
   car lent for this visit (NEWPLAY.LOAN) or null; on: the switch */
export function loanTune(base, loan, on) {
  if (on === undefined) on = PARK_TWO;
  const X = loan && on ? loan.FAST : null;
  if (!X) return base;
  const bv = base ? base.VEHICLE : TUNE.VEHICLE, ba = base ? base.ASSIST : TUNE.ASSIST;
  const V = Object.assign(Object.create(bv), X.VEHICLE || {}), A = Object.assign(Object.create(ba), X.ASSIST || {});
  for (const k of Object.keys(X.SCALE || {})) {
    if (k in TUNE.VEHICLE) V[k] = bv[k] * X.SCALE[k];
    else if (k in TUNE.ASSIST) A[k] = ba[k] * X.SCALE[k];
  }
  return { VEHICLE: V, ASSIST: A };
}
