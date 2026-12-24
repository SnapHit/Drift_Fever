/* THE OTHER CAR IN A RACE OF THIS MODE, whoever drives it (briefs/VERSUS.md):
   a person on another phone, carried forward to now (ahead.js); a
   recorded run of a person, driven along its path (board/ghost.js); or
   one of the game's own rivals in his own physics world, with the same car
   and the same boost as the player (rivals/driver.js). The three have one
   shape, so main.js draws and times any of them alike and none can push
   the player's car: they pass through each other.

     step()               once a physics step of the player's (not a person's: theirs is their phone's)
     frame(ms, dt, alpha) { pose, world, fade, dist, speed } to draw and to time by, or null
     home()               the race ms he crossed the line at, or null (a person's is the room's to say) */
import { createWorld, STEP } from '../physics/world.js';
import { createProgress } from '../loop/progress.js';
import { createPlayer } from '../rivals/players.js';
import { gridStart } from '../rivals/rival.js';
import { createPathGhost } from '../board/ghost.js';
import { readSample, BOARD } from '../board/rules.js';
import { VFLAG } from './rules.js';
import { createAhead, createRoad } from './ahead.js';
import { createBoost } from './boost.js';
import { versusTune } from './car.js';
import { distAt } from './runs.js';
import { VERSUS } from '../tune.js';

const TURN = Math.PI * 2, near = a => Math.atan2(Math.sin(a), Math.cos(a));
/* a car the scene can draw from a few numbers: wheels, lights, marks and smoke read these */
function shell(ground) {
  const car = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, wvx: 0, wvz: 0, rearSlide: 0, hb: 0, spinning: 0, drifting: 0, boost: 0, brake: 0, steer: 0, wheelF: 0, wheelR: 0, pitch: 0, roll: 0, slip: 0 };
  const world = { car, ground, hit: null, touching: false, wallNx: 0, wallNz: 0 };
  function dress(p, dt) {
    const slide = Math.abs(p.slip || 0) * 360 / TURN, F = p.flags || 0, on = !!(F & VFLAG.SLIDING);
    car.x = p.x; car.y = p.y; car.z = p.z; car.yaw = p.yaw; car.speed = p.speed; car.wvx = -Math.sin(p.yaw + (p.slip || 0)) * p.speed; car.wvz = -Math.cos(p.yaw + (p.slip || 0)) * p.speed; car.slip = p.slip || 0; car.steer = p.steer || 0;
    car.rearSlide = on ? Math.max(0.9, Math.min(2, slide / 12)) : Math.min(0.85, slide / 12);
    car.hb = F & VFLAG.HANDBRAKE ? 1 : 0; car.spinning = F & VFLAG.SPINNING ? 1 : 0; car.drifting = F & VFLAG.DRIFTING ? 1 : 0; car.boost = F & VFLAG.BOOST ? 1 : 0; car.brake = F & VFLAG.BRAKING ? 1 : 0;
    car.wheelF += p.speed / 0.33 * dt; car.wheelR += (car.hb ? p.speed * 0.3 : p.speed) / 0.33 * dt;
    /* the body lies on the road: the bank and the climb under it, turned to the way it points */
    if (p.heading !== undefined) { const r = near(p.yaw - p.heading), b = Math.tan(p.bank || 0), g = p.grade || 0; car.pitch = Math.atan(g * Math.cos(r) - b * Math.sin(r)); car.roll = Math.atan(b * Math.cos(r) + g * Math.sin(r)); }
  }
  return { car, world, dress };
}

/* a person. race: versus/client.js; track, along0 */
export function personFoe(race, track, along0) {
  const A = createAhead(track, along0), sh = shell(track), pose = { x: 0, y: 0, z: 0, yaw: 0, car: sh.car }, out = { pose, world: sh.world, mult: 1, fade: 0, dist: 0, speed: 0, age: 0 };
  /* on the grid until his first place comes */
  const g = gridStart(track, race.S.seat === 0 ? -1 : 1);
  return {
    kind: 'person', ahead: A,
    step() { /* his phone drives him */ },
    frame(ms, dt) {
      const p = race.S.them;
      if (!p || ms < 0) { Object.assign(pose, { x: g.x, y: g.y, z: g.z, yaw: g.yaw }); sh.dress({ ...g, speed: 0, slip: 0, steer: 0, flags: 0, heading: g.heading }, dt); out.dist = 0; out.speed = 0; out.fade = 0; out.age = ms > 0 ? ms / 1000 : 0; return out; }
      A.frame(p, ms, dt, pose); sh.dress(pose, dt); out.fade = A.state.fade; out.dist = A.state.at; out.speed = A.state.speed; out.age = A.state.age;
      return out;
    },
    home: () => null,
    reset() { A.reset(); },
  };
}

/* a recorded run: { name, ms, path (bytes) } */
export function recordedFoe(run, track, along0, metres) {
  const ghost = createPathGhost({ ...run, score: 0 }), sh = shell(track), pose = { x: 0, y: 0, z: 0, yaw: 0, car: sh.car }, out = { pose, world: sh.world, mult: 1, fade: 0, dist: 0, speed: 0, age: 0 };
  const view = new DataView(run.path.buffer, run.path.byteOffset, run.path.byteLength), n = run.path.length / BOARD.BYTES, a = {}, b = {};
  const road = createRoad(track, along0), under = {};
  let k = 0, fade = 0;
  return {
    kind: 'recorded', ghost,
    step() { ghost.step(); k++; },
    frame(ms, dt, alpha) {
      ghost.pose(alpha, pose); pose.car = sh.car;
      const s = Math.max(0, Math.min(n - 1.001, (k - 1 + alpha) / BOARD.EVERY)), i = Math.floor(s), t = s - i;
      readSample(view, i, a); readSample(view, Math.min(n - 1, i + 1), b);
      out.dist = distAt(a) + (distAt(b) - distAt(a)) * t; out.speed = Math.min(80, Math.hypot(b.x - a.x, b.z - a.z) * BOARD.HZ);
      const go = Math.atan2(-(b.x - a.x), -(b.z - a.z)), slip = out.speed > 4 ? near(go - pose.yaw) : 0, slide = Math.abs(slip) > 0.2 && Math.abs(slip) < 1.7;
      road.centre(out.dist, under);
      sh.dress({ ...pose, speed: out.speed, slip, steer: Math.max(-0.5, Math.min(0.5, slip)), flags: slide ? VFLAG.SLIDING | VFLAG.DRIFTING : 0, heading: under.heading, bank: under.bank, grade: under.grade }, dt);
      if (ghost.state.done) fade = Math.min(1, fade + dt / 1.4);
      out.fade = fade;
      return out;
    },
    home: () => (ghost.state.done ? run.ms : null),
    reset() { ghost.reset(); k = 0; fade = 0; },
    metres,
  };
}

/* one of the game's rivals, driving the mode's car: D is how he drives this track (versus/drivers.js): drive, his driver's numbers; the pace he keeps to, m/s, on grip (cap) and in a slide (st), over which he lifts, as a newcomer does; and how much of the boost in a corner he makes (per: a poorer driver earns less), which is spent at full throttle like anybody's */
export function rivalFoe(D, track, side, laps, metres) {
  const start = gridStart(track, side), ground = Object.assign({}, track, { start }), world = createWorld(ground, { tune: versusTune() }), boost = createBoost(track, { PER_CORNER: VERSUS.BOOST.PER_CORNER * D.per }), progress = createProgress(track, laps);
  const driver = createPlayer(ground, 'slide', D.drive), q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: 0, handbrake: r.handbrake ? 1 : 0 }), STOP = { steer: 0, throttle: 0, brake: 0, handbrake: 1 };
  const prev = {}, pose = { x: 0, y: 0, z: 0, yaw: 0, car: world.car }, out = { pose, world, mult: 1, fade: 0, dist: 0, speed: 0, age: 0 }, c = world.car;
  let dist = 0, along = world.along, steps = 0, home = null;
  const keep = () => { prev.x = c.x; prev.y = c.y || 0; prev.z = c.z; prev.yaw = c.yaw; };
  keep();
  return {
    kind: 'rival', world, boost,
    step() {
      const inp = home === null ? q(driver.input(world)) : STOP;
      if (home === null && !boost.state.firing && c.speed > (c.drifting ? D.st : D.cap)) inp.throttle = 0;
      keep(); world.stepWorld(inp); boost.step(world); steps++;
      let d = world.along - along; if (d < -track.length / 2) d += track.length; else if (d > track.length / 2) d -= track.length;
      along = world.along; dist += d;
      if (home !== null) { out.fade = Math.min(1, out.fade + STEP / 1.4); return; }
      progress.step(world);
      if (progress.state.finished) home = (steps - (d > 0 ? Math.max(0, Math.min(1, (dist - metres) / d)) : 0)) * STEP * 1000;
    },
    frame(ms, dt, alpha) { pose.x = prev.x + (c.x - prev.x) * alpha; pose.y = prev.y + ((c.y || 0) - prev.y) * alpha; pose.z = prev.z + (c.z - prev.z) * alpha; pose.yaw = prev.yaw + near(c.yaw - prev.yaw) * alpha; pose.car = c; out.dist = dist - c.speed * STEP * (1 - alpha); out.speed = c.speed; return out; },
    home: () => home,
    reset() { world.reset(); boost.reset(); progress.reset(); driver.reset(); dist = 0; along = world.along; steps = 0; home = null; out.fade = 0; keep(); },
  };
}
