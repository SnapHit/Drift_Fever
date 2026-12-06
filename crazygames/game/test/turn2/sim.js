/* SHARED BY THE TURN PROBES (test/turn2/). Career tracks in Node, no
   browser: the world, a car's handling built as physics/profile.js
   builds it for a touch player in the career, and the scripted stranger
   on the slider (newplay/slider.js) driving it through the slider's own
   curve with steering drives (AUTO_GO: the thumb on the slider holds the
   throttle, GO held otherwise as the stranger holds it). Not the page:
   no prompts, no countdown, no scoring. It is for the physics' share of
   a newcomer's walls, quickly; the page's numbers come from
   newplay/pads.js. */
import { createWorld, STEP } from '../../src/physics/world.js';
import { FIRST, NEWPLAY, TURN } from '../../src/tune.js';
import { carTune } from '../../src/garage/roster.js';
import { layer, roundTwoLayer } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec } from '../../src/loop/modes.js';
import { PADS } from '../../src/input/pads.js';
import { makeSliderThumbs } from '../newplay/slider.js';
import { cruiseThrottle } from '../../src/turn.js';
export { cruiseThrottle };

export { STEP };
export const FULL = { power: 3, grip: 3, steer: 3 };
const pace = t => loanTune(t, { FAST: FIRST.PACE }, true);
/* a career car as a touch player drives it; turn: with ?turn=2's numbers over it; extra: a trial over that */
export function touchCar(id, up, turn, extra) {
  let t = id === 'starter' ? pace(layer(carTune('starter', up || null), FIRST)) : pace(roundTwoLayer(carTune(id, up || null), id));
  t = layer(t, NEWPLAY.PADS);
  if (turn) t = layer(t, TURN);
  return extra ? layer(t, extra) : t;
}
export function keysCar(id, up, turn, extra) {
  let t = id === 'starter' ? pace(layer(carTune('starter', up || null), FIRST)) : pace(roundTwoLayer(carTune(id, up || null), id));
  if (turn) t = layer(t, TURN);
  return extra ? layer(t, extra) : t;
}
export const track = i => trackFor(careerSpec(i));
/* the slider's steering for a thumb at x of its half (input/pads.js steerAt), rounded as the pads round it */
export function sliderSteer(x, ui) {
  const P = ui || PADS, a = Math.abs(x), v = a <= P.DEAD ? 0 : Math.pow((a - P.DEAD) / (1 - P.DEAD), P.CURVE);
  return Math.round(Math.sign(x) * v * 1000) / 1000;
}
const q = v => Math.round(v * 100) / 100;

/* One stranger, laps of a track. opts: { laps, autoGo (true), brakes (false: the stranger's own BRAKE presses are dropped), ui (the slider's numbers), maxS }.
   Returns per lap contacts, and every wall contact with where and how fast. */
export function drive(ground, tune, seed, opts) {
  const o = opts || {}, laps = o.laps || 3, world = createWorld(ground, { tune });
  world.reset();
  const th = makeSliderThumbs(ground, seed, {});
  if (o.thumb) o.thumb(th);   // a trial of the stranger: th.T and th.P are read live
  const L = ground.length, car = world.car;
  let lap = 0, prevAlong = world.along, t = 0, contacts = 0, hard = 0, putBack = 0, was = false, vSum = 0, n = 0, slideT = 0;
  const hits = [], corner = ground.corners.map(c => ({ from: c.from, to: c.to, radius: c.radius, vIn: [], vMin: [], hit: 0, passes: 0 }));
  let inC = -1;
  const maxS = o.maxS || 240;
  while (lap < laps && t < maxS) {
    const b = th.frame(world, { state: 'drive', prompt: null });
    const steer = b.touch ? sliderSteer(b.steer, o.ui) : 0;
    const go = o.noGo ? 0 : b.go, auto = o.autoGo !== false && b.touch && !go;   // input/pads.js read(): the slider drives while GO is not held
    let throttle = go || auto ? 1 : 0;
    if (auto && o.cruise) throttle = cruiseThrottle(car, o.cruise === true ? TURN.CRUISE : o.cruise);
    const inp = { steer: q(steer), throttle: q(throttle), brake: 0, handbrake: o.brakes === false ? 0 : (b.hb ? 1 : 0) };
    for (let k = 0; k < 2; k++) {
      world.stepWorld(inp);
      if (world.touching && !was) { contacts++; hits.push({ along: +world.along.toFixed(0), v: +car.speed.toFixed(1), lap, side: world.lateral > 0 ? 'left' : 'right' }); if (inC >= 0) corner[inC].hit++; }
      if (world.hit && world.hit.hard) hard++;
      if (world.respawned) putBack++;
      was = world.touching;
      if (car.drifting) slideT += STEP;
      t += STEP;
      if (prevAlong - world.along > L / 2) lap++;
      prevAlong = world.along;
    }
    vSum += car.speed; n++;
    let ci = -1;
    for (let i = 0; i < corner.length; i++) if (world.along >= corner[i].from && world.along <= corner[i].to) ci = i;
    if (ci !== inC) { if (ci >= 0) { corner[ci].passes++; corner[ci].vIn.push(car.speed); corner[ci].vMin.push(car.speed); } inC = ci; }
    else if (ci >= 0) { const a = corner[ci].vMin; a[a.length - 1] = Math.min(a[a.length - 1], car.speed); }
  }
  return { seed, laps: lap, seconds: +t.toFixed(1), contacts, perLap: +(contacts / Math.max(1, lap)).toFixed(2), hard, putBack, mean: +(vSum / n).toFixed(1), slideShare: +(slideT / t).toFixed(2), hits, corner, log: th.log, finished: lap >= laps };
}
export const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
export function crowd(ground, tune, seeds, opts) {
  const runs = seeds.map(s => drive(ground, tune, s, opts));
  const per = runs.map(r => r.perLap);
  return { runs, median: +median(per).toFixed(2), worst: Math.max(...per), mean: +(per.reduce((a, b) => a + b, 0) / per.length).toFixed(2), putBack: runs.reduce((a, r) => a + r.putBack, 0), hard: runs.reduce((a, r) => a + r.hard, 0), speed: +median(runs.map(r => r.mean)).toFixed(1), unfinished: runs.filter(r => !r.finished).length, seconds: +median(runs.map(r => r.seconds)).toFixed(1) };
}
