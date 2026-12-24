/* THE BOOST (briefs/VERSUS.md, 24 December 2026): what makes drifting pay
   in a race against another person, where the first across the line wins
   and nothing else counts. Only this mode has it: the physics' own
   slingshot (TUNE.VEHICLE.BOOST_*) stays off everywhere, because it fires
   as a slide ends, which is often mid corner.

   HOW IT IS EARNED. While the car slides through a bend the tank fills
   by the angle the ROAD turns under it, not by the clock and not by how
   far the car is thrown sideways, once it has carried round a little of
   it (SLIDE_MIN), so a twitch earns nothing. So a corner is worth the same however
   it is slid, a wiggle down a straight is worth nothing (the road does
   not turn), nor is a donut on the spot, and a lap's boost has a ceiling
   nobody can beat: the lap's own corners.

   HOW IT IS SPENT. By itself, once the slide is over, the car points down
   the road, no wall is touched and the road ahead is straight for long
   enough; it stops before the next bend and what is left is kept. The
   push is the vehicle's own boost (car.boost, vehicle.js), which this
   holds on while it fires, so the field of view and the streaks that
   already read it show it.

   Pure and stepped at the physics rate, from the world's state alone. */
import { VERSUS } from '../tune.js';
import { STEP } from '../physics/vehicle.js';

const DEG = 180 / Math.PI;
const near = a => Math.atan2(Math.sin(a), Math.cos(a));

/* For each centre sample (2 m apart): how sharply the road bends there (radians a metre, positive left, the sharpest within BEND_NEAR), and how many metres of straight are ahead of it */
function readRoad(track, B) {
  const C = track.centre, n = C.length, loop = track.kind === 'circuit', at = i => loop ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  const raw = new Float64Array(n), bend = new Float64Array(n), clear = new Float64Array(n);
  for (let i = 0; i < n; i++) raw[i] = near(C[at(i + 2)].heading - C[at(i - 2)].heading) / 8;
  const k = Math.round(B.BEND_NEAR / 2);
  for (let i = 0; i < n; i++) { let m = 0; for (let j = -k; j <= k; j++) { const v = raw[at(i + j)]; if (Math.abs(v) > Math.abs(m)) m = v; } bend[i] = m; }
  const far = Math.ceil(B.SEE / 2);
  for (let i = 0; i < n; i++) { let j = 0; while (j < far && Math.abs(raw[at(i + j)]) < 1 / B.STRAIGHT_R) j++; clear[i] = j * 2; }
  return { raw, bend, clear };
}

export function createBoost(track, tuning) {
  const B = Object.assign({}, VERSUS.BOOST, tuning || {}), S = { tank: 0, max: B.MAX, filling: false, firing: false, fired: 0, earned: 0, spent: 0, lost: 0 };
  const road = readRoad(track, B);
  let along = null, settled = 0, turned = 0;
  function reset() { S.tank = 0; S.filling = false; S.firing = false; S.fired = 0; S.earned = 0; S.spent = 0; S.lost = 0; along = null; settled = 0; turned = 0; }
  /* after world.stepWorld, every step */
  function step(world) {
    const c = world.car, i = world.centreIndex, L = track.length;
    let d = along === null ? 0 : world.along - along;
    if (track.kind === 'circuit') { if (d < -L / 2) d += L; else if (d > L / 2) d -= L; }
    along = world.along;
    S.filling = false;
    if (world.respawned || (world.hit && world.hit.hard)) { const left = world.respawned ? 0 : S.tank * B.KEEP; S.lost += S.tank - left; S.tank = left; }   // put back on the road, it is gone; a hard hit leaves most of it
    const slip = Math.abs(c.slip) * DEG, bend = road.bend[i];
    /* sliding the corner's own way: a right hand bend (bend < 0) with the nose right of the travel (slip > 0) */
    const slide = c.drifting && slip >= B.MIN_ANGLE && c.speed >= B.MIN_SPEED && c.vx > 0 && !world.touching;
    if (slide && Math.abs(bend) > 1 / B.STRAIGHT_R && c.slip * bend < 0 && d > 0 && d < 3) {
      turned += Math.abs(bend) * d * DEG;
      if (turned > B.SLIDE_MIN) { const got = Math.min(B.MAX - S.tank, Math.abs(bend) * d * DEG / 90 * B.PER_CORNER); S.filling = true; S.tank += got; S.earned += got; }
    } else if (!c.drifting) turned = 0;
    settled = !c.drifting && slip < B.SETTLED ? settled + STEP : 0;
    const nose = Math.abs(near(c.yaw - track.centre[i].heading)) * DEG, ahead = road.clear[i];
    const ok = settled >= B.SETTLE_T && !world.touching && c.hb === 0 && c.vx > B.MIN_SPEED && nose < B.NOSE && S.tank > 0;
    if (S.firing) { if (!ok || ahead < Math.max(B.STOP_M, c.speed * B.STOP_T)) S.firing = false; }
    else if (ok && S.tank >= B.FIRE_MIN && ahead >= Math.max(B.START_M, c.speed * B.START_T)) { S.firing = true; S.fired++; }
    if (S.firing) { S.tank = Math.max(0, S.tank - STEP); S.spent += STEP; c.boost = 2 * STEP; } else c.boost = 0;
  }
  reset();
  return { state: S, step, reset, road, numbers: B };
}
