/* THE PLAYER'S HANDLING PROFILE (briefs/PRO-CONTROLS.md, 22 November
   2026). Easy is the game as it always was: the car as the garage tunes
   it, carTune's pair or null for the plain starter. Pro layers one of
   PROFILES.PRO's variants over that pair the way the roster layers a car
   over TUNE: objects whose prototypes are the car's own, with the
   variant's numbers as own properties, so the ?tune=1 panel still reaches
   every number the variant does not set, a car keeps its character
   everywhere else, and a grip or steering upgrade still counts through
   SCALE. Only the player's car is ever given a profile: rivals build
   their own tune and never come here.

   A profile is { controls: 'easy' } or { controls: 'pro', variant }, and
   a ghost records one of those, so it replays with the handling it was
   driven with (loop/ghost.js). */
import { loanTune } from '../park/loan.js';
import { TUNE, PROFILES, FIRST, NEWPLAY, CARS2, TURN } from '../tune.js';
import { carTune } from '../garage/roster.js';
import { FIRST_ON } from '../first.js';
import { CARS2_ON } from '../cars2.js';
import { TURN_ON } from '../turn.js';

export const EASY = Object.freeze({ controls: 'easy' });
/* the slider and the pedals on touch (briefs/NEW-PLAYER.md, ?pads=2): Easy's slide, with NEWPLAY.PADS over the car */
export const PADS = Object.freeze({ controls: 'pads' });

/* A set of numbers layered over a handling pair (or TUNE itself for
   null): VEHICLE and ASSIST set a number, SCALE multiplies the pair's
   own. A Pro variant is layered so, and the first minute's starter. */
export function layer(base, X) {
  const bv = base ? base.VEHICLE : TUNE.VEHICLE, ba = base ? base.ASSIST : TUNE.ASSIST;
  const V = Object.assign(Object.create(bv), X.VEHICLE || {}), A = Object.assign(Object.create(ba), X.ASSIST || {});
  for (const k of Object.keys(X.SCALE || {})) {
    if (k in TUNE.VEHICLE) V[k] = bv[k] * X.SCALE[k];
    else if (k in TUNE.ASSIST) A[k] = ba[k] * X.SCALE[k];
  }
  return { VEHICLE: V, ASSIST: A };
}

/* Is this the first minute's starter (briefs/FIRST-MINUTE.md): the
   player's starter coupe with ?first=2, driven on Easy (every touch run,
   and a keyboard or a pad on Easy). Pro keeps the starter as it was:
   under Pro's throttle the kind wall turned into riding the walls
   (review/first/REPORT.md), and Pro's variants wait for the author's
   pick by play. Rivals never come here. */
export const firstStarter = (carId, profile) => FIRST_ON && carId === 'starter' && !(profile && profile.controls === 'pro');

/* Is this a paid car on round 2's handling (briefs/ALL-CARS.md,
   ?cars=2): any car but the starter, the player's, with round 2 on, on
   Easy or the slider and pedals. Pro keeps every car as it was, as it
   keeps the starter. Rivals never come here. */
export const cars2Car = (carId, profile) => CARS2_ON && FIRST_ON && carId !== 'starter' && CARS2.SHIP.includes(carId) && !!CARS2.REV[carId] && !(profile && profile.controls === 'pro');   // a car not in CARS2.SHIP is stopped: main's handling, switch or not
/* Is the player's car on round 2's handling at all: the first minute's
   starter, or a paid car with ?cars=2. Its ghosts are kept under first:
   (main.js firstKey). */
export const roundTwo = (carId, profile) => firstStarter(carId, profile) || cars2Car(carId, profile);

/* Round 2's handling over a pair: FIRST, then the car's own numbers in
   CARS2.CAR (none for the starter, whose FIRST is its own). Whatever
   the switches say: handlingFor asks them, and the probes in Node,
   where every switch is off, reach the handling here. */
export function roundTwoLayer(base, carId) {
  const t = layer(base, FIRST), X = carId !== 'starter' && CARS2.CAR[carId];
  return X ? layer(t, X) : t;
}
/* the handling a car and its upgrades get on round 2's handling, on Easy: for the probes (game/test/cars2/) */
export function roundTwoTune(carId, up) { return roundTwoLayer(carTune(carId, up), carId); }

/* The variant named, or null when it is not one. */
export function proVariant(v) { return PROFILES.PRO_VARIANTS.includes(v) ? PROFILES.PRO[v] : null; }

/* A profile from anything (a ghost record's fields, the address), Easy
   when it is not a whole Pro one. */
export function profileOf(controls, variant) {
  if (controls === 'pads') return PADS;
  return controls === 'pro' && proVariant(variant) ? { controls: 'pro', variant } : EASY;
}

/* The turn's numbers over a pair (TURN in tune.js), whatever the switch
   says: handlingFor asks it, the probes in Node reach it here. */
export function turnLayer(base) { return layer(base, TURN); }
/* Is this car one the turn reaches: on round 2's handling (the starter, a paid car, or a car asked for with first, as the park's loan is), not on Pro */
export const turned = (carId, profile, first) => roundTwo(carId, profile) || !!(first && FIRST_ON && !(profile && profile.controls === 'pro'));

/* Does this car let a held slide go when it is steered the other way
   (HOLD_LET, TURN in tune.js, 1 January 2027)? A ghost recorded on one
   says so (letgo), and one without the word was driven before it: it
   replays with the slide held, as it was driven (loop/ghost.js), and is
   raced as ever. */
export const letsGo = (carId, profile) => TURN_ON && turned(carId, profile) && TURN.ASSIST.HOLD_LET > 0;
export const heldOn = tune => tune && tune.ASSIST.HOLD_LET > 0 ? layer(tune, { ASSIST: { HOLD_LET: 0 } }) : tune;

/* The handling the physics reads for the player's car, upgrades and
   profile. Easy returns exactly carTune's answer, the same object shape
   the game always built, so nothing about an Easy run changes. */
export function handlingFor(carId, up, profile, first) {
  let base = carTune(carId, up);
  /* the first minute's starter, on Easy (briefs/FIRST-MINUTE.md); and
     any car asked for with first, as the park's loan is
     (briefs/NEW-PLAYER.md, NEWPLAY.LOAN.first) */
  const starter = firstStarter(carId, profile), paid = !starter && !first && cars2Car(carId, profile);
  if (starter || (first && FIRST_ON && !(profile && profile.controls === 'pro'))) base = layer(base, FIRST);
  /* every paid car the player drives, with ?cars=2 (briefs/ALL-CARS.md):
     FIRST and the car's own numbers; never the loan, which keeps FIRST
     alone above */
  else if (paid) base = roundTwoLayer(base, carId);
  /* the career's pace (FIRST.PACE, 5 December 2026): the starter and every
     paid car on this handling at the loan's pace; never the loan itself
     (first), which takes its own in park/loan.js */
  if ((starter && !first) || paid) base = loanTune(base, { FAST: FIRST.PACE }, true);
  /* the turn (?turn=2, src/turn.js): the held turn's grip over every car on round 2's handling, the loan included; never Pro */
  if (TURN_ON && turned(carId, profile, first)) base = turnLayer(base);
  /* the slider and the pedals (briefs/NEW-PLAYER.md), on any car */
  if (profile && profile.controls === 'pads') return layer(base, NEWPLAY.PADS);
  const P = profile && profile.controls === 'pro' ? proVariant(profile.variant) : null;
  if (!P) return base;
  return layer(base, P);
}

/* What a ghost keeps of a profile: nothing on Easy (a ghost with no
   profile is Easy, as every ghost before this round is), else the
   variant and its revision. */
export function ghostFields(profile) {
  if (profile && profile.controls === 'pads') return { controls: 'pads', padsrev: NEWPLAY.PADS.rev };
  if (!profile || profile.controls !== 'pro') return {};
  return { controls: 'pro', variant: profile.variant, prorev: proVariant(profile.variant).rev };
}
