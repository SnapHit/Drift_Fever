/* THE SLALOM, BY A STEADY HAND (10 December 2026, the author: "the
   slalom is still too difficult, I still can't complete it manually").
   In Node: the park's loan as a touch player drives it, started 70 m
   before the first cone and headed along the line, steered by a plain
   follower (heading and offset to a weaving line, the slider's own
   curve) and held to a speed by lifting off (no BRAKE, which slides
   with steering). For each held speed and each weave (how far either
   side of the cone line the follower passes each cone), the park's own
   judge counts the slalom: the best count, and the cones knocked.
   A person is not this follower; what it shows is the speed a weave
   through these cones allows at all, and how much room there is.
     node game/test/park2/slalom.js [--json] */
import { createWorld, STEP } from '../../src/physics/world.js';
import { FIRST, NEWPLAY, LOOP } from '../../src/tune.js';
import { carTune } from '../../src/garage/roster.js';
import { layer } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';
import { stuntPark } from '../../src/park/layout.js';
import { createParkJudge } from '../../src/park/challenges.js';
import { sliderSteer } from '../turn2/sim.js';

const SPEEDS = [12, 15, 18, 22, 26, 30, 35], WEAVES = [2.5, 4, 6];
const tune = layer(loanTune(layer(carTune(NEWPLAY.LOAN.car, NEWPLAY.LOAN.up), FIRST), NEWPLAY.LOAN, true), NEWPLAY.PADS);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function run(v, A, lag = 0) {
  const base = stuntPark(true), S = base.park.slalom, x0 = S.x[0], xn = S.x[S.n - 1], step = S.n > 1 ? (xn - x0) / (S.n - 1) : 30, k = Math.PI / step;
  const ground = Object.assign({}, base, { start: { x: x0 - 70, z: S.z - A * Math.cos(k * -70), yaw: -Math.PI / 2 } });
  const world = createWorld(ground, { tune }), judge = createParkJudge(ground), car = world.car;
  world.reset();
  const zAt = x => S.z - A * Math.cos(k * (x - x0));
  const Sc = { drifting: false, gap: 0, drift: 0 };
  let best = 0, t = 0; const q = [];   // lag: seconds between what the hand sees and its thumb moving, as a person's reaction
  while (t < 40 && car.x < xn + 30) {
    const look = Math.max(6, car.speed * 0.45), xl = car.x + look;
    const off = zAt(xl) - car.z, aim = Math.atan2(-look, -off);   // the heading to the line's point a look ahead (yaw: 0 is -z, -pi/2 is +x)
    const err = wrap(aim - car.yaw);
    let s = Math.max(-1, Math.min(1, -err * 2.2));   // a positive steer turns the yaw down
    const x = Math.sign(s) * Math.pow(Math.abs(s), 1 / 1.6);   // where a thumb sits on the slider for that steer
    q.push(sliderSteer(Math.max(-1, Math.min(1, x)))); const late = q.length > Math.round(lag / (2 * STEP)) ? q.shift() : 0;
    const inp = { steer: late, throttle: car.speed < v ? 1 : 0, brake: 0, handbrake: 0 };
    for (let j = 0; j < 2; j++) { world.stepWorld(inp); judge.step(world, Sc); t += STEP; }
    best = Math.max(best, judge.state.value.slalom);
  }
  return { best, knocked: world.conesKnocked, n: S.n, step: Math.round(step) };
}
if (import.meta.url === 'file://' + process.argv[1]) {
  const T = LOOP.PARK.TARGETS.slalom, rows = [];
  for (const A of WEAVES) for (const v of SPEEDS) { const r = run(v, A); rows.push({ A, v, ...r }); }
  const n = rows[0].n;
  console.log(`cones ${n}, ${rows[0].step} m apart; levels ${T.join(', ')}`);
  for (const A of WEAVES) console.log(`weave ${A} m: ` + SPEEDS.map(v => { const r = rows.find(q => q.A === A && q.v === v); return `${v} m/s ${r.best}/${n}${r.knocked ? ' (' + r.knocked + ' knocked)' : ''}`; }).join(' | '));
  const slow = [];
  for (const v of SPEEDS) { const r = run(v, 4, 0.2); slow.push(r); }
  console.log('weave 4 m, the hand 0.2 s late: ' + SPEEDS.map((v, i) => `${v} m/s ${slow[i].best}/${n}`).join(' | '));
  const gold = rows.filter(r => r.best >= T[2]).map(r => r.v), top = gold.length ? Math.max(...gold) : 0;
  const lateTop = Math.max(0, ...SPEEDS.filter((v, i) => slow[i].best >= T[2]));
  const straight = run(20, 0);   // the follower held to the cone line itself: into the cones
  console.log(`straight down the cone line at 20 m/s: counted ${straight.best}, ${straight.knocked} knocked`);
  const ok = top >= 30 && lateTop >= 26 && straight.best <= 1;
  console.log((ok ? 'PASS ' : 'FAIL ') + `gold is reached up to ${top} m/s (${Math.round(top * 3.6)} km/h) by the steady hand, and up to ${lateTop} m/s (${Math.round(lateTop * 3.6)} km/h) by the late one; the bar is 30 m/s (108 km/h) for the steady hand and 26 m/s (94 km/h) for the late one, and straight down the cone line counts no more than 1 (SLALOM_BESIDE). Known answer: the slalom of 9 December (seven cones 30 m apart, a knock starting the count again) reaches gold only up to 22 m/s, caught`);
  if (!ok) process.exitCode = 1;
  if (process.argv.includes('--json')) console.log(JSON.stringify(rows));
}
