/* THE PARK'S RUNOUT (7 December 2026, after the author: "I always
   crashed into walls when I was doing the speed arch challenge ...
   there's not enough runway beyond the arch"). In Node, the park's loan
   as the game builds it on the slider (NEWPLAY.LOAN through
   handlingFor and loanTune), on open ground: how far it travels from a
   speed to a stop on BRAKE alone, after a second at that speed to react.
   Then the park as it ships (PARK2.BOUNDS): for the trap's gold (225
   km/h) and a long run up's 250 km/h, driven north or south through the
   trap's line, the car must stop before the wall in front of it with
   room to spare; and every other side keeps at least 150 m of open
   floor beyond the outermost thing in the park.

   Known answer: the bounds before (553 by 378 m, 6 December 2026) fail,
   north of the trap.

   node game/test/park2/runout.js */
import { createWorld } from '../../src/physics/world.js';
import { NEWPLAY } from '../../src/tune.js';
import { handlingFor } from '../../src/physics/profile.js';
import { loanTune } from '../../src/park/loan.js';
import { stuntPark, PARK2 } from '../../src/park/layout.js';

const L = NEWPLAY.LOAN, STEP = 1 / 120, REACT = 1.0, SPARE = 20, SIDE = 150;
const tune = loanTune(handlingFor(L.car, L.up, { controls: 'pads' }, true), L, true);
const open = () => { const g = stuntPark(true); g.walls = []; g.cones = []; g.bounds = { minX: -9e3, maxX: 9e3, minZ: -9e3, maxZ: 9e3 }; g.start = { x: 0, z: 0, yaw: 0 }; return g; };

/* from a standstill, GO to kmh, then a second more at it, then BRAKE: metres from reaching kmh to stopped */
function stop(kmh) {
  const w = createWorld(open(), { tune }); w.reset();
  let t = 0;
  while (w.car.speed < kmh / 3.6 && t < 40) { w.stepWorld({ steer: 0, throttle: 1, brake: 0, handbrake: 0 }); t += STEP; }
  if (w.car.speed < kmh / 3.6 - 0.5) return null;
  const x0 = w.car.x, z0 = w.car.z;
  for (let k = 0; k < REACT / STEP; k++) w.stepWorld({ steer: 0, throttle: 1, brake: 0, handbrake: 0 });
  for (t = 0; w.car.speed > 0.5 && t < 20; t += STEP) w.stepWorld({ steer: 0, throttle: 0, brake: 0, handbrake: 1 });
  return Math.hypot(w.car.x - x0, w.car.z - z0);
}
const need = { 225: stop(225), 250: stop(250) };

/* the outermost thing in the park, walls other than its edge and the cones */
function content(g) {
  const b = { minX: 1e9, maxX: -1e9, minZ: 1e9, maxZ: -1e9 };
  const add = (x, z) => { b.minX = Math.min(b.minX, x); b.maxX = Math.max(b.maxX, x); b.minZ = Math.min(b.minZ, z); b.maxZ = Math.max(b.maxZ, z); };
  for (const w of g.walls) if (w.place !== 'edge') for (const p of w.points) add(p.x, p.z);
  for (const c of g.cones || []) add(c.x, c.z);
  return b;
}
function judge(B) {
  const g = stuntPark(true), T = PARK2.TRAP, c = content(g), out = { bounds: B, fails: [] };
  out.north = T.z - B.minZ; out.south = B.maxZ - T.z;
  for (const k of [225, 250]) {
    if (need[k] === null) { out.fails.push(k + ' km/h never reached'); continue; }
    if (out.north < need[k] + SPARE) out.fails.push(`north of the trap ${out.north} m, ${k} km/h needs ${need[k].toFixed(0)} + ${SPARE}`);
    if (out.south < need[k] + SPARE) out.fails.push(`south of the trap ${out.south} m, ${k} km/h needs ${need[k].toFixed(0)} + ${SPARE}`);
  }
  out.side = { west: +(c.minX - B.minX).toFixed(0), east: +(B.maxX - c.maxX).toFixed(0), north: +(c.minZ - B.minZ).toFixed(0), south: +(B.maxZ - c.maxZ).toFixed(0) };
  for (const s in out.side) if (out.side[s] < SIDE - 1) out.fails.push(`${s} ${out.side[s]} m beyond the outermost thing, under ${SIDE}`);
  return out;
}
const now = judge(PARK2.BOUNDS), before = judge({ minX: -214, maxX: 339, minZ: -234, maxZ: 144 });
console.log('BRAKE to a stop after a second to react:', Object.entries(need).map(([k, v]) => `${k} km/h ${v ? v.toFixed(0) : '?'} m`).join(', '));
console.log('as it ships:', JSON.stringify({ north: now.north, south: now.south, side: now.side }), now.fails.length ? 'FAIL ' + now.fails.join('; ') : 'pass');
console.log('known answer, the bounds before:', before.fails.length ? 'caught: ' + before.fails.join('; ') : 'MISSED');
const ok = !now.fails.length && before.fails.length > 0;
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
