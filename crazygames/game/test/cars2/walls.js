/* MEASURE 4, KIND WALLS (briefs/ALL-CARS.md). Each car, plain and fully
   upgraded, the starter as the reference, without the switch ('old')
   and with it ('new'): on the first long straight of career track 1 the
   car is set going at SPEED m/s at each of ANGLES degrees off the road,
   towards its left wall, the throttle on and the steering let go (a
   thumb that has given up), and driven until AFTER seconds past the
   first touch. Read: the speed kept AFTER seconds on, as a share of the
   speed it met the wall with; the nose's angle to the road then
   (degrees still pointing into the wall; 0 is along it); whether the
   hit was hard; whether it was put back on the road (stuck).
   The bar: with the switch no car is put back at any angle, and at the
   steep angle (where main's walls stop a car dead) every car keeps more
   speed and points less into the wall than without; the shallow
   angles, where the wall's own push turns the car along it either way,
   are reported beside the starter.
   Known answer: main's starter before round 2 (carTune, no FIRST)
   loses most of its speed at the steep angle; and the switch's layer
   taken out (each car's 'old') reads the same as it.

   node game/test/cars2/walls.js [--configs a,b]   writes review/cars2/walls.json */
import * as C from './lib.js';
import { createWorld, STEP } from '../../src/physics/world.js';
import { carTune } from '../../src/garage/roster.js';

export const WALLS = {
  SPEED: 25,            // m/s it meets the wall at (90 km/h; a paid car's pace through track 1)
  ANGLES: [15, 35, 70], // degrees off the road towards the wall: a glance, a mistake, nose first
  AFTER: 0.5,           // s after the first touch it is read
  LIMIT: 4,             // s to reach the wall
  TRACK: 0,             // career track 1
  AT: 0.45,             // share of the way along the longest straight the car starts
};
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const CONFIGS = arg('--configs', C.CONFIGS.map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const DEG = 180 / Math.PI;
const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

const track = C.trackFor(C.careerSpec(WALLS.TRACK));
/* the longest stretch with no corner */
function straight() {
  const cs = track.corners.slice().sort((a, b) => a.from - b.from);
  let best = null;
  for (let i = 0; i < cs.length; i++) { const a = cs[i].to, b = i + 1 < cs.length ? cs[i + 1].from : cs[0].from + track.length; if (!best || b - a > best.len) best = { from: a, len: b - a }; }
  return ((best.from + best.len * WALLS.AT) % track.length + track.length) % track.length;
}
const ALONG = straight();

export function hitWall(tune, angle) {
  const C0 = track.centre[Math.round(ALONG / 2) % track.centre.length];
  const yaw = C0.heading + angle / DEG;   // +yaw turns left: towards the left wall
  const world = createWorld(Object.assign({}, track, { start: { along: ALONG, x: C0.x, y: C0.y || 0, z: C0.z, yaw, heading: C0.heading } }), { tune });
  const car = world.car;
  car.wvx = -Math.sin(yaw) * WALLS.SPEED; car.wvz = -Math.cos(yaw) * WALLS.SPEED;
  let touchT = -1, met = 0, hard = false, put = false, t = 0;
  for (; t < WALLS.LIMIT + WALLS.AFTER + 1; t += STEP) {
    const sp = Math.hypot(car.wvx, car.wvz);
    world.stepWorld({ steer: 0, throttle: 1, brake: 0, handbrake: 0 });
    if (world.respawned) put = true;
    if (world.hit && world.hit.hard) hard = true;
    if (touchT < 0 && (world.touching || world.hit)) { touchT = t; met = sp; }
    if (touchT >= 0 && t - touchT >= WALLS.AFTER) break;
    if (touchT < 0 && t > WALLS.LIMIT) break;
  }
  const c = track.centre[world.centreIndex];
  const nose = wrap(car.yaw - c.heading) * DEG;   // + still to the left, into the wall
  return { angle, met: +met.toFixed(1), kept: touchT >= 0 ? +(Math.hypot(car.wvx, car.wvz) / met).toFixed(2) : null, nose: +nose.toFixed(1), hard, put, touched: touchT >= 0 };
}

if (process.argv[1] && process.argv[1].endsWith('walls.js')) {
  const out = { WALLS, along: ALONG, cars: {} };
  for (const cfg of CONFIGS) {
    out.cars[cfg.label] = {};
    for (const h of ['old', 'new']) {
      out.cars[cfg.label][h] = WALLS.ANGLES.map(a => hitWall(C.tuneOf(cfg.car, cfg.up, h), a));
      console.log(cfg.label.padEnd(16) + h.padEnd(5) + out.cars[cfg.label][h].map(r => r.angle + ' deg: kept ' + r.kept + ', nose ' + r.nose + (r.hard ? ' hard' : '') + (r.put ? ' PUT BACK' : '')).join(' | '));
    }
  }
  const k = WALLS.ANGLES.map(a => hitWall(carTune('starter', null), a));
  out.known = k;
  console.log('main\'s starter before round 2: ' + k.map(r => r.angle + ' deg: kept ' + r.kept + ', nose ' + r.nose).join(' | '));
  C.say(k.every(r => r.touched), 'every run met the wall');
  const S = WALLS.ANGLES.length - 1;
  for (const cfg of CONFIGS) {
    if (cfg.car === 'starter') continue;
    const o = out.cars[cfg.label].old, n = out.cars[cfg.label].new;
    C.say(n.every(r => r.touched && !r.put) && n[S].kept > o[S].kept && Math.abs(n[S].nose) < Math.abs(o[S].nose), cfg.label + ': with the switch, never put back; nose first (' + WALLS.ANGLES[S] + ' degrees) the speed kept ' + o[S].kept + ' to ' + n[S].kept + ', the nose ' + o[S].nose + ' to ' + n[S].nose + ' degrees (all angles kept ' + o.map(r => r.kept).join('/') + ' to ' + n.map(r => r.kept).join('/') + ')');
  }
  const olds = CONFIGS.filter(c => c.car !== 'starter').map(c => out.cars[c.label].old[S].kept);
  C.say(k[S].kept < 0.3 && olds.every(v => v < 0.3), 'known answer: main\'s starter before round 2 keeps ' + k[S].kept + ' nose first, and every car without the layer ' + olds.join('/') + ' (all under 0.3): caught');
  C.writeJson('walls.json', out);
  console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
  process.exit(C.failed() ? 1 : 0);
}
