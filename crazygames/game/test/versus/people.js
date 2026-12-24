/* DOES DRIFTING PAY FOR ORDINARY PEOPLE (briefs/VERSUS.md)? boost.js holds
   the mode to scripted drivers who slide well; as first built it passed
   them and failed everybody else (the independent test of 24 December
   2026, whose model this is).

   THE SAME PERSON TWICE: the same hands, the same mistakes at every
   corner and the same habits of steering, once only steering and once
   sliding the corners too, from the same start, both with the boost.
   hands   0 (test/newplay/slider.js's clumsy stranger) to 1 (tidy): how
           late he sees, how his thumb overshoots and wanders, how badly he
           judges where a corner begins
   habits  0 (the way of driving a search found best for those hands) to 1
           (whatever people do), drawn once a person and the same in both
   THE BAR, on every track of the set, over hands .25, .5 and .75 and
   habits .5 and 1: sliding is ahead by at least 0.8 s in the mean of the
   six medians, and wins at least 58% of the races; and over the whole set
   no kind of person loses more than half a second by it (the clumsiest,
   with the worst habits, come out level; as first built they lost six).
   Known answer: the car and the boost as first built (a slide of 30 to 46
   degrees, a tank emptied by a hard hit) miss it.
   It is a model of hands. No person has been measured.

   node game/test/versus/people.js [--n 20] [--tracks 0,2]     (from crazygames/) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createProgress } from '../../src/loop/progress.js';
import { gridStart } from '../../src/rivals/rival.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec, CAREER } from '../../src/loop/modes.js';
import { cruiseThrottle } from '../../src/turn.js';
import { VERSUS } from '../../src/tune.js';
import { createBoost } from '../../src/versus/boost.js';
import { versusTune } from '../../src/versus/car.js';
import { SET } from '../../src/versus/set.js';
import { sliderSteer } from '../turn2/sim.js';

const args = process.argv.slice(2), arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), N = +arg('--n', 20), WHICH = arg('--tracks', '') ? arg('--tracks', '').split(',').map(Number) : SET.map(s => s.index), tracks = SET.filter(s => WHICH.includes(s.index));
const rng = s => { s = (s >>> 0) || 1; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: 0, handbrake: r.handbrake ? 1 : 0 });
const made = new Map(), track = i => { if (!made.has(i)) made.set(i, trackFor(careerSpec(i))); return made.get(i); };
/* the way of driving a search of 380 found for these hands, each style searched alike */
const TECH = {grip: {0.25: {LOOK: 1.232, FULL: 15.562, DEAD: 0.503, LEAD: 0.263, APEX: 0.713, OUT: 0.391, OUT_M: 20.48, GO: 12.741, ENTRY: 39.901, BRAKE_M: 41.085}, 0.5: {LOOK: 1.209, FULL: 14.319, DEAD: 1.074, LEAD: 0.171, APEX: 0.688, OUT: 0.306, OUT_M: 24.087, GO: 32.031, ENTRY: 40, BRAKE_M: 32.775}, 0.75: {LOOK: 1.269, FULL: 14.653, DEAD: 2.698, LEAD: 0.148, APEX: 0.645, OUT: 0.669, OUT_M: 60, GO: 0, ENTRY: 37.167, BRAKE_M: 45}}, drift: {0.25: {LOOK: 1.3, FULL: 29.992, DEAD: 3.119, LEAD: 0.4, APEX: -0.2, OUT: 0.062, OUT_M: 31.839, GO: 25.133, ENTRY: 23.982, BRAKE_M: 13.496, START: 8.413, PUSH: 0.578, FB: 0.792, END: 59.286, END_T: 0.725, R_MAX: 61.211, HOLD: 3.524}, 0.5: {LOOK: 1.272, FULL: 28.861, DEAD: 2.61, LEAD: 0.4, APEX: 0.269, OUT: 0.004, OUT_M: 37.681, GO: 40.878, ENTRY: 28.446, BRAKE_M: 39.572, START: 6.806, PUSH: 0.602, FB: 1.868, END: 68.35, END_T: 0.616, R_MAX: 60.082, HOLD: 1.503}, 0.75: {LOOK: 1.291, FULL: 26.107, DEAD: 2.03, LEAD: 0.384, APEX: 0.513, OUT: -0.2, OUT_M: 52.11, GO: 103.682, ENTRY: 32.83, BRAKE_M: 12.512, START: 0.919, PUSH: 0.3, FB: 0.982, END: 18.786, END_T: 0.425, R_MAX: 50.872, HOLD: 0.2}}};

/* ---- the person ---- */
const lerp = (a, b, k) => a + (b - a) * k, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), DEG = 180 / Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const person = s => ({
  REACT: lerp(0.32, 0.15, s),        // s from seeing to doing
  HZ: lerp(1.8, 3.4, s), DAMP: lerp(0.4, 0.8, s),   // the thumb's spring
  WANDER: lerp(0.2, 0.04, s),        // of the slider's half, the aim's slow wander (sd)
  LETGO: lerp(0.09, 0, s),           // chance a second of the thumb coming off for a third of a second
  START: lerp(10, 2.5, s),           // m, sd: where a slide is begun, and where a braking is
  END: lerp(24, 6, s),               // degrees, sd: when a slide is let go
  PUSH: lerp(0.3, 0.06, s),          // sd of how far the slider is pushed into a slide, as a share
  SPEED: lerp(3, 0.8, s),            // m/s, sd: the speed judged before a corner
});
const TECH0 = {
  grip: { LOOK: 0.7, FULL: 16, DEAD: 2, LEAD: 0.15, APEX: 0.2, OUT: 0.2, OUT_M: 35, GO: 60, ENTRY: 30, BRAKE_M: 25 },
  drift: { LOOK: 0.7, FULL: 16, DEAD: 2, LEAD: 0.15, APEX: 0.2, OUT: 0.2, OUT_M: 35, GO: 60, ENTRY: 33, BRAKE_M: 25, START: 6, PUSH: 0.8, FB: 0.6, END: 10, END_T: 0.5, R_MAX: 60, HOLD: 9 },
};
const ordinary = (style, tech, skill, err) => (t, seed, x) => {
  const E = { ...person(skill), ...(err || {}) }, K = tech, r = rng(seed * 104729 + 17), gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / 0.7071; };
  const C = t.centre, n = C.length, L = t.length, at = i => ((i % n) + n) % n, DT = 1 / 60, react = E.REACT * (0.85 + 0.3 * r()), lag = Math.max(1, Math.round(react / DT)), w = 2 * Math.PI * E.HZ;
  const corners = t.corners.map(c => ({ from: c.from, to: c.to, dir: c.dir === 'left' ? -1 : 1, radius: c.radius, deg: (c.to - c.from) / c.radius * DEG }));
  const buf = [], S = { x: 0, v: 0, wander: 0, off: 0, slide: null, tried: null, letHb: 0, lap: 0, was: null, draws: new Map() };
  /* a corner's own errors, drawn once a lap, the same whatever the style */
  const drawn = (c, lap) => { const k = c.from + ':' + lap; if (!S.draws.has(k)) { const g = rng(seed * 7307 + Math.round(c.from) * 31 + lap * 977), z = () => { let u = 0; for (let i = 0; i < 6; i++) u += g(); return (u - 3) / 0.7071; }; S.draws.set(k, { start: z() * E.START + (E.START_BIAS || 0), end: z() * E.END + (E.END_BIAS || 0), push: 1 + z() * E.PUSH + (E.PUSH_BIAS || 0), speed: z() * E.SPEED, skip: g() }); } return S.draws.get(k); };
  const next = s => { let best = null, ahead = Infinity; for (const c of corners) { if (s >= c.from && s <= c.to) return { c, ahead: 0 }; const a = ((c.from - s) % L + L) % L; if (a < ahead) { ahead = a; best = c; } } return { c: best, ahead }; };
  /* the point he looks at: on the road LOOK s ahead, out before a corner, in through it */
  function aim(world) { const car = world.car, look = Math.max(6, car.speed * K.LOOK), i = at(world.centreIndex + Math.round(look / 2)), p = C[i], a = next(((world.along + look) % L + L) % L), half = p.width / 2 - 2.5; let off = 0; if (a.c) off = a.ahead === 0 ? K.APEX * half * a.c.dir : a.ahead < K.OUT_M ? -K.OUT * half * a.c.dir : 0;   // to the right
    return [p.x + Math.cos(p.heading) * off, p.z - Math.sin(p.heading) * off]; }
  return world => {
    const car = world.car, sliding = !!S.slide || car.drifting, [tx, tz] = aim(world), dirOf = sliding && car.speed > 4 ? Math.atan2(-car.wvx, -car.wvz) : car.yaw;
    if (S.was !== null && S.was - world.along > L / 2) S.lap++; S.was = world.along;
    /* + is to the right: how far off his way the point is, by the nose on grip, by the way he is going in a slide */
    const e = wrap(dirOf - Math.atan2(-(tx - car.x), -(tz - car.z))) * DEG, cn = next(world.along);
    let left = 0; if (S.slide) { const c = S.slide.c, j = at(world.centreIndex + Math.round(car.speed * K.END_T / 2)); let to = C[j].heading; const past = ((c.to - world.along) % L + L) % L; if (car.speed * K.END_T > past && past < L / 2) to = C[at(Math.round(c.to / 2) + 1)].heading; left = wrap(car.yaw - to) * DEG * c.dir; }   // degrees the nose still has to turn to point down the road
    buf.push({ e, left, along: world.along, v: car.speed, ahead: cn.ahead, c: cn.c }); if (buf.length > lag + 7) buf.shift();
    const P = buf[Math.max(0, buf.length - 1 - lag)], P0 = buf[0], seenE = P.e + K.LEAD * (P.e - P0.e) * 10;
    S.wander += (-S.wander * 1.5 + E.WANDER * Math.sqrt(3) * gauss() / Math.sqrt(DT)) * DT;
    if (S.off > 0) S.off -= DT; else if (!S.slide && r() < E.LETGO * DT) S.off = 0.33;
    let want = Math.abs(seenE) > K.DEAD ? clamp(seenE / K.FULL, -1, 1) : 0, hb = 0, go = P.ahead > K.GO || (P.ahead > 0 && P.v < 20);
    const c = P.c, d = c ? drawn(c, S.lap) : null, key = c ? c.from + ':' + S.lap : '';
    if (style === 'drift' && !S.slide && c && c.radius <= K.R_MAX && c.deg >= 50 && S.tried !== key && P.v > 12 && (P.ahead > 0 ? P.ahead <= K.START + d.start : ((P.along - c.from) >= -(K.START + d.start) && (P.along - c.from) < (c.to - c.from) * 0.6))) { S.slide = { c, t: 0, push: clamp(K.PUSH * d.push, 0.15, 1), end: K.END + d.end }; S.tried = key; }
    if (S.slide) {
      S.slide.t += DT; const c1 = S.slide.c;
      if (S.slide.t > react + 0.25 && P.left < S.slide.end || S.slide.t > 7 || (S.slide.t > 1 && car.speed < 8)) { S.slide = null; want = 0; }
      else { want = c1.dir * clamp(S.slide.push + K.FB * P.e * c1.dir / 30, 0.08, 1); hb = S.slide.t < K.HOLD ? 1 : 0; go = false; }
    } else if (P.ahead > 0 && P.ahead < K.BRAKE_M + (d ? d.start : 0) && P.v > K.ENTRY + (d ? d.speed : 0) && !(style === 'drift' && c.radius <= K.R_MAX)) { want = 0; go = false; if (Math.abs(S.x) < 0.06) hb = 1; }   // slowing: the slider centred, then BRAKE
    want = clamp(want + S.wander * (want === 0 && hb ? 0 : 1), -1, 1);
    if (S.off > 0) { S.x = 0; S.v = 0; } else { S.v += (w * w * (want - S.x) - 2 * E.DAMP * w * S.v) * DT; S.x += S.v * DT; if (S.x > 1) { S.x = 1; S.v = Math.min(0, S.v); } else if (S.x < -1) { S.x = -1; S.v = Math.max(0, S.v); } }
    const touch = S.off <= 0;
    return { steer: touch ? sliderSteer(S.x) : 0, throttle: go ? 1 : touch ? cruiseThrottle(car, x.cruise || VERSUS.CRUISE) : 0, handbrake: hb };
  };
};
/* HABITS. Nobody drives the way a search finds best. h from 0 (the best way for these hands) to 1 (habits as they come): what a person does alike in both styles (where he looks, how hard he turns the slider, his line, when he holds GO, the speed he likes) is drawn once and is the same for his steering self and his sliding self; and how he slides is drawn once too: where he starts, how far he pushes, how much he corrects, when he lets go, how long he holds BRAKE. Drawn evenly from what a person could reasonably do. */
const HABIT = { LOOK: [0.55, 1.3], FULL: [9, 30], DEAD: [1, 4], LEAD: [0, 0.4], APEX: [-0.1, 0.6], OUT: [0, 0.6], OUT_M: [15, 45], GO: [15, 100], ENTRY: [24, 38], BRAKE_M: [10, 40] };
const SLIDES = { START: [-6, 22], PUSH: [0.45, 1], FB: [0, 1.6], END: [0, 60], END_T: [0.3, 0.9], HOLD: [0.3, 6] };
function habits(best, style, h, seed) {
  const r = rng(seed * 6151 + 11), K = { ...best }, mix = (k, [a, b]) => { const v = a + (b - a) * r(); K[k] = best[k] + (v - best[k]) * h; };
  for (const k in HABIT) mix(k, HABIT[k]); if (style === 'drift') for (const k in SLIDES) mix(k, SLIDES[k]);
  return K;
}
/* one person: hands s, habits h, one style. best: THAT STYLE'S OWN best way (tech.json grip or drift). Giving both selves the sliding search's was a mistake of mine (trials.mjs still does it): a slider never uses ENTRY and BRAKE_M in the bends he slides, so the search left them at chance, and the steering self then braked for nothing. At habits 1 every number a steerer uses is drawn, and it makes no difference */
const somebody = (style, best, s, h) => (t, seed, x) => ordinary(style, habits(best, style, h, seed), s)(t, seed, x);

/* one race; hands asked sixty times a second, as a phone's screen is */
function run(T, seed, hands, o) {
  const x = o || {}, t = track(T.index), s = gridStart(t, 1), r = rng(seed * 7919), h = s.heading, across = (r() - 0.5) * 1.2, back = -r() * 1.5; s.x += -Math.cos(h) * across - Math.sin(h) * back; s.z += Math.sin(h) * across - Math.cos(h) * back; s.yaw += (r() - 0.5) * 0.06;
  const w = createWorld(Object.assign({}, t, { start: s }), { tune: versusTune(x.extra) }), p = createProgress(t, T.laps), b = createBoost(t, x.numbers), f = hands(t, seed, x); let k = 0, inp = null;
  while (k * STEP < 170 && !p.state.finished) { if (k % 2 === 0) inp = q(f(w)); w.stepWorld(inp); b.step(w); p.step(w); k++; }
  return { t: k * STEP, walls: w.hits, earned: b.state.earned, spent: b.state.spent };
}
const seeds = Array.from({ length: N }, (_, i) => i + 501), PEOPLE = [[0.25, 0.5], [0.25, 1], [0.5, 0.5], [0.5, 1], [0.75, 0.5], [0.75, 1]], sg = (v, n) => (v >= 0 ? '+' : '') + v.toFixed(n === undefined ? 1 : n);
const measure = (T, o) => PEOPLE.map(([s, h]) => { const g = seeds.map(k => run(T, k, somebody('grip', TECH.grip[s], s, h), o)), d = seeds.map(k => run(T, k, somebody('drift', TECH.drift[s], s, h), o)); return { hands: s, habits: h, lead: median(g.map((x, i) => x.t - d[i].t)), won: mean(g.map((x, i) => (d[i].t < x.t ? 1 : 0))), grip: median(g.map(x => x.t)), earned: mean(d.map(x => x.earned)), spent: mean(d.map(x => x.spent)), walls: [mean(g.map(x => x.walls)), mean(d.map(x => x.walls))] }; });
let fails = 0; const say = (ok, s) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + s); }, all = [], out = { n: N, tracks: [] };
for (const T of tracks) { const r = measure(T), lead = mean(r.map(x => x.lead)), won = mean(r.map(x => x.won)); all.push(r); out.tracks.push({ track: T.index + 1, people: r });
  say(lead >= 0.8 && won >= 0.58, 'track ' + (T.index + 1) + ' ' + CAREER[T.index].name + ': sliding is ahead by ' + r.map(x => sg(x.lead) + ' (' + (100 * x.won).toFixed(0) + '%)').join(', ') + '; in the mean ' + sg(lead) + ' s, ' + (100 * won).toFixed(0) + '% of races; steering alone takes ' + r.map(x => x.grip.toFixed(0)).join(', ') + ' s; ' + mean(r.map(x => x.spent)).toFixed(1) + ' s of boost of ' + mean(r.map(x => x.earned)).toFixed(1) + ' earned; walls ' + mean(r.map(x => x.walls[0])).toFixed(0) + ' and ' + mean(r.map(x => x.walls[1])).toFixed(0)); }
PEOPLE.forEach(([s, h], k) => { const l = mean(all.map(r => r[k].lead)), w = mean(all.map(r => r[k].won)); say(l > -0.5, 'hands ' + s + ', habits ' + h + ', over the set: ' + sg(l) + ' s, ' + (100 * w).toFixed(0) + '% of races'); });
const T0 = tracks[Math.min(2, tracks.length - 1)], was = measure(T0, { extra: { ASSIST: { DRIFT_ANGLE: 30, DRIFT_RANGE: 16, DRIFT_CARVE: 1 } }, numbers: { KEEP: 0 } }), wl = mean(was.map(x => x.lead));
say(wl < 0.8, 'known answer: as first built, on track ' + (T0.index + 1) + ', ' + sg(wl) + ' s, which misses the bar: ' + (wl < 0.8 ? 'CAUGHT' : 'MISSED'));
const f = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'review', 'versus', 'people.json'); if (tracks.length === SET.length) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(out, null, 1)); }
console.log(fails ? '\n' + fails + ' failed' : '\nall passed'); process.exit(fails ? 1 : 0);
