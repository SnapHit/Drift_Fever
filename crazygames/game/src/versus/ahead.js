/* THE OTHER PERSON'S CAR, WHERE IT IS NOW (briefs/VERSUS.md, "What is
   seen agrees with what is said"). The stunt park draws others a little
   in the past, which is smooth and costs nothing there; in a race it
   would show you winning by a length and then tell you that you lost. So
   here the last place heard is carried forward to this moment: along the
   road, as cars go, at the pace it was making, with its slide and its
   place across the road kept. A new place corrects the picture over a
   tenth of a second rather than with a jump.

   Two answers come out, and they are kept apart. AT is the best estimate
   of how far into the run the other car is this instant, for the place
   and the gap, straight from its last place on the shared clock. The
   picture is AT smoothed, for the eye. Neither ever decides anything:
   the room does (versus/rules.js).

   Pure: a track and numbers in, numbers out. */
import { VFLAG } from './rules.js';

export const AHEAD = {
  CARRY:     1.6,     // s a car is carried on past its last place at full trust; after that it slows to a stop over COAST
  COAST:     1.0,
  SPEED_UP:  0.35,    // s of its gathering or losing speed that is believed; past that it holds the speed it had
  ACC_MAX:   22,      // m/s^2, the most believed
  TAU:       0.10,    // s, how fast the picture follows a correction
  SNAP:      22,      // m out, and the picture jumps instead
  ACROSS:    0.5,     // s of drift across the road that is believed
  FADE:      [1.6, 3.2],   // s with nothing heard: from solid to nearly gone
  FADED:     0.72,    // how far gone that is
};
const near = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;

/* the road as a race reads it: a point some metres into the run, and where across it. along0: the grid's own place on the track */
export function createRoad(track, along0) {
  const C = track.centre, n = C.length, at = i => ((i % n) + n) % n;
  const out = { x: 0, y: 0, z: 0, heading: 0, half: 0, bank: 0, grade: 0 };
  /* the centre line at d metres into the run */
  function centre(d, o) {
    const s = (d + along0) / 2, i = Math.floor(s), t = s - i, a = C[at(i)], b = C[at(i + 1)], r = o || out;
    r.x = mix(a.x, b.x, t); r.y = mix(a.y || 0, b.y || 0, t); r.z = mix(a.z, b.z, t); r.heading = a.heading + near(b.heading - a.heading) * t; r.half = mix(a.width, b.width, t) / 2; r.bank = mix(a.bank || 0, b.bank || 0, t); r.grade = ((b.y || 0) - (a.y || 0)) / 2;
    return r;
  }
  const c0 = {};
  return {
    centre,
    /* how far left of the centre a point is, d metres in */
    across(d, x, z) { const c = centre(d, c0); return (x - c.x) * -Math.cos(c.heading) + (z - c.z) * Math.sin(c.heading); },
    /* the point itself: lat metres left of the centre, on the road's height and bank */
    point(d, lat, o) { const c = centre(d, c0); o.x = c.x - Math.cos(c.heading) * lat; o.z = c.z + Math.sin(c.heading) * lat; o.y = c.y - lat * Math.tan(c.bank); o.heading = c.heading; o.bank = c.bank; o.grade = c.grade; o.half = c.half; return o; },
  };
}

/* one other car. place(): the last heard { t (race ms), x, z, yaw, vx, vz, dist, slip, steer, flags, was } or null */
export function createAhead(track, along0) {
  const road = createRoad(track, along0), c = {}, S = { on: false, at: 0, speed: 0, age: 0, d: 0, lat: 0, rel: 0, fade: 0, over: 0 };
  let read = null, base = null;
  function understand(p) {
    if (p === read) return base;
    read = p;
    road.centre(p.dist, c);
    const fx = -Math.sin(c.heading), fz = -Math.cos(c.heading), lx = -Math.cos(c.heading), lz = Math.sin(c.heading);
    const lat = (p.x - c.x) * lx + (p.z - c.z) * lz, go = p.vx * fx + p.vz * fz, side = p.vx * lx + p.vz * lz;
    /* the pace along the road's middle, from the last two places where they are near enough (the inside of a bend covers it faster than the car goes), else from the car's own speed */
    const w = p.was, span = w ? (p.t - w.t) / 1000 : 0, rate = span > 0.05 && span < 0.6 ? clamp((p.dist - w.dist) / span, go - 14, go + 14) : go;
    const acc = w && base && base.span > 0.05 && span < 0.6 ? clamp((rate - base.rate) / span, -AHEAD.ACC_MAX, AHEAD.ACC_MAX) : 0;
    base = { t: p.t, dist: p.dist, lat, side, rate, acc: base ? base.acc * 0.4 + acc * 0.6 : acc, span, rel: near(p.yaw - c.heading), turn: w && span > 0.05 && span < 0.6 ? clamp(near(p.yaw - w.yaw) / span, -3, 3) : 0, slip: p.slip, steer: p.steer, flags: p.flags };
    return base;
  }
  /* now: the race's clock, ms; dt: s since the last frame */
  function frame(p, now, dt, out) {
    if (!p) { S.on = false; return null; }
    const b = understand(p), age = Math.max(0, (now - b.t) / 1000), full = Math.min(age, AHEAD.CARRY), late = clamp(age - AHEAD.CARRY, 0, AHEAD.COAST);
    const u = Math.min(full, AHEAD.SPEED_UP), v = Math.max(0, b.rate + b.acc * u);
    const run = b.rate * u + b.acc * u * u / 2 + v * (full - u) + v * (late - late * late / (2 * AHEAD.COAST));
    S.at = b.dist + Math.max(0, run); S.speed = late >= AHEAD.COAST ? 0 : v * (1 - late / AHEAD.COAST); S.age = age; S.over = b.flags & VFLAG.HOME ? 1 : 0;
    const q = road.centre(S.at, c), room = Math.max(1, q.half - 1.1), lat = clamp(b.lat + b.side * Math.min(age, AHEAD.ACROSS) * (1 - Math.min(age, AHEAD.ACROSS)), -room, room);
    const rel = b.rel + clamp(b.turn, -1.2, 1.2) * Math.min(age, 0.12) * (b.flags & VFLAG.SLIDING ? 1 : 0);
    if (!S.on || Math.abs(S.at - S.d) > AHEAD.SNAP) { S.on = true; S.d = S.at; S.lat = lat; S.rel = rel; }
    else { const k = 1 - Math.exp(-dt / AHEAD.TAU); S.d += S.speed * dt; S.d += (S.at - S.d) * k; S.lat += (lat - S.lat) * k; S.rel += near(rel - S.rel) * k; }
    S.fade = AHEAD.FADED * clamp((age - AHEAD.FADE[0]) / (AHEAD.FADE[1] - AHEAD.FADE[0]), 0, 1);
    road.point(S.d, S.lat, out); out.yaw = out.heading + S.rel; out.speed = S.speed; out.slip = b.slip; out.steer = b.steer; out.flags = b.flags; out.fade = S.fade;
    return out;
  }
  return { state: S, frame, road, reset() { S.on = false; read = null; base = null; S.fade = 0; } };
}
/* who is in front, and by how many seconds: mine and theirs are metres into the run; kept from flickering when level (HOLD m) */
export function standing(mine, theirs, speedMine, speedTheirs, was) {
  const d = mine - theirs, place = Math.abs(d) < 0.4 && was ? was : d >= 0 ? 1 : 2;
  return { place, gap: Math.abs(d) / Math.max(9, place === 1 ? speedTheirs : speedMine) };
}
