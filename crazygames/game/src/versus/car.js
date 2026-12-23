/* THE CAR EVERYONE DRIVES IN THIS MODE (briefs/VERSUS.md, "Equal cars").
   The starter coupe exactly as a phone player drives it in the career
   (round 2's handling at the career's pace, the turn's grip, the slider
   and pedals' profile), with VERSUS.CAR over it, whatever car, upgrades,
   paint or controls a player has, so the race is between two people and
   not two garages. Built from the tables and never from the switches on
   the address, so a phone on an odd link still races the same car. */
import { FIRST, NEWPLAY, TURN, VERSUS } from '../tune.js';
import { layer } from '../physics/profile.js';
import { carTune } from '../garage/roster.js';

export function versusTune(extra) {
  let t = layer(carTune('starter', null), FIRST);
  t = layer(t, FIRST.PACE);
  t = layer(t, TURN);
  t = layer(t, NEWPLAY.PADS);
  t = layer(t, VERSUS.CAR);
  if (extra) t = layer(t, extra);
  /* one flat pair, not eight layers: the physics reads these numbers hundreds of thousands of times a second */
  const flat = o => { const f = {}; for (const k in o) f[k] = o[k]; return f; };
  return { VEHICLE: flat(t.VEHICLE), ASSIST: flat(t.ASSIST) };
}
