/* DRIFTING MUST PAY (briefs/VERSUS.md), in Node: on every track of the
   set, everybody in the mode's one car (versus/car.js) with the boost
   (versus/boost.js), over N disturbed starts (up to 0.6 m across, 1.5 m
   back and 1.7 degrees round from the grid, the same for each driver).

   1  THE BAR. The scripted players of rivals/players.js, each with the
      numbers a search found quickest for it in this car on this track
      (players.json: the grip driver was given two and a half times the
      sliding one's tries, and marked on time alone, walls and all). The
      better of slide and mixed beats grip by at least 1.5 s in the median
      and in at least 80% of pairs. The sliding drivers meet no more walls
      than with the boost off, on the median and the mean.
   2  A NEWCOMER. The scripted strangers on the slider
      (test/newplay/slider.js), steering alone and holding GO, 400 starts
      each (twenty could not tell one more wall in eighteen from chance):
      every one finishes, 45 to 80 s in the median, and the same stranger
      from the same start meets no more walls with the boost than without:
      the median of the pairs no higher, the mean no higher than chance
      alone would put it or one wall in sixteen, and over the set no more
      than one in fifty (24 December 2026: a quarter of a wall more a run,
      on 27, as some odd slides do earn a push).
   3  CHEATS, each against the good driver: flat out at everything, with no
      brake and with the walls to turn it; the same, wiggling BRAKE and
      the wheel down every straight to fill the tank; donuts on the spot;
      a slide held against the bend. None fills it as a corner does, and
      none is quicker.
   Known answers: with the boost's numbers at nothing nothing is earned;
   with the career's own car (its slide, its held turn) the bar is missed.

   node game/test/versus/boost.js [--n 20] [--crowd 400] [--only 1] [--tracks 0,2]  (from crazygames/) */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createProgress } from '../../src/loop/progress.js';
import { createPlayer } from '../../src/rivals/players.js';
import { gridStart } from '../../src/rivals/rival.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec, CAREER } from '../../src/loop/modes.js';
import { cruiseThrottle } from '../../src/turn.js';
import { VERSUS, TURN, FIRST } from '../../src/tune.js';
import { createBoost } from '../../src/versus/boost.js';
import { versusTune } from '../../src/versus/car.js';
import { SET } from '../../src/versus/set.js';
import { makeSliderThumbs } from '../newplay/slider.js';
import { sliderSteer } from '../turn2/sim.js';

const here = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const N = +arg('--n', 20), CROWD = +arg('--crowd', 400), ONLY = arg('--only', '123'), WHICH = arg('--tracks', '') ? arg('--tracks', '').split(',').map(Number) : SET.map(s => s.index), tracks = SET.filter(s => WHICH.includes(s.index));
const NUMBERS = JSON.parse(fs.readFileSync(path.join(here, 'players.json'), 'utf8'));
const q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: Math.round(r.brake * 100) / 100, handbrake: r.handbrake ? 1 : 0 });
const median = a => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }, mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const rng = s => { s = (s >>> 0) || 1; return () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
let fails = 0; const out = { n: N, car: VERSUS.CAR, boost: VERSUS.BOOST, bar: [], newcomers: [], cheats: [] };
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

const made = new Map(), track = i => { if (!made.has(i)) made.set(i, trackFor(careerSpec(i))); return made.get(i); };
function startOf(t, seed) { const s = gridStart(t, 1), r = rng(seed * 7919), h = s.heading, across = (r() - 0.5) * 1.2, back = -r() * 1.5; s.x += -Math.cos(h) * across - Math.sin(h) * back; s.z += Math.sin(h) * across - Math.cos(h) * back; s.yaw += (r() - 0.5) * 0.06; return s; }
/* one run: hands(world, boost) => the input for the next two steps or one */
function run(T, seed, hands, o) {
  const x = o || {}, t = track(T.index), w = createWorld(Object.assign({}, t, { start: startOf(t, seed) }), { tune: x.tune || versusTune() }), p = createProgress(t, T.laps), b = x.boost === false ? null : createBoost(t, x.numbers), f = hands(t, w, b);
  let k = 0, sliding = 0, put = 0, contacts = 0, was = false, top = 0; const most = (x.most || 200) / STEP;
  while (k < most && !p.state.finished) { w.stepWorld(f(w)); if (b) b.step(w); if (w.respawned) put++; if (w.touching && !was) contacts++; was = w.touching; if (w.car.drifting) sliding++; top = Math.max(top, w.car.speed); p.step(w); k++; }
  return { t: k * STEP, home: p.state.finished, hits: w.hits, hard: w.hardHits, contacts, put, slide: sliding / k, top, earned: b ? b.state.earned : 0, spent: b ? b.state.spent : 0, fired: b ? b.state.fired : 0 };
}
const player = (kind, i) => t => { const p = createPlayer(t, kind, NUMBERS[i][kind], null); return w => q(p.input(w)); };
const seeds = Array.from({ length: N }, (_, i) => i + 1), name = T => CAREER[T.index].name;

/* ---- 1 ---- */
if (ONLY.includes('1')) for (const T of tracks) {
  const go = (kind, o) => seeds.map(s => run(T, s, player(kind, T.index), o)), grip = go('grip'), kinds = { slide: go('slide'), mixed: go('mixed') }, best = median(kinds.slide.map(r => r.t)) <= median(kinds.mixed.map(r => r.t)) ? 'slide' : 'mixed', on = kinds[best], off = go(best, { boost: false });
  const lead = seeds.map((_, k) => grip[k].t - on[k].t), wins = lead.filter(x => x > 0).length, hit = r => r.map(x => x.hits);
  const row = { track: T.index + 1, name: name(T), laps: T.laps, grip: +median(grip.map(r => r.t)).toFixed(1), slide: +median(kinds.slide.map(r => r.t)).toFixed(1), mixed: +median(kinds.mixed.map(r => r.t)).toFixed(1), best, off: +median(off.map(r => r.t)).toFixed(1), lead: +median(lead).toFixed(1), pairs: wins + '/' + N, walls: { grip: +mean(hit(grip)).toFixed(1), on: [median(hit(on)), +mean(hit(on)).toFixed(2)], off: [median(hit(off)), +mean(hit(off)).toFixed(2)] }, boost: +mean(on.map(r => r.spent)).toFixed(1), top: Math.round(Math.max(...on.map(r => r.top)) * 3.6) };
  out.bar.push(row);
  say(row.lead >= 1.5 && wins >= 0.8 * N && [grip, on].every(r => r.every(x => x.home)), 'track ' + row.track + ' ' + row.name + ', ' + T.laps + ' laps: grip ' + row.grip + ' s, slide ' + row.slide + ', mixed ' + row.mixed + ' (' + best + ' with the boost off ' + row.off + '): ahead by ' + row.lead + ' s in the median, ' + row.pairs + ' pairs; ' + row.boost + ' s of boost, up to ' + row.top + ' km/h');
  say(row.walls.on[0] <= row.walls.off[0] && row.walls.on[1] <= row.walls.off[1] + 1e-9, '  walls of the sliding driver, median and mean: ' + row.walls.on.join(' and ') + ' with the boost, ' + row.walls.off.join(' and ') + ' without (grip ' + row.walls.grip + ')');
}

/* ---- 2 ---- */
const stranger = (seed, go) => (t, w) => { const th = makeSliderThumbs(t, seed, {}); let k = 0, inp = null; void w; return world => { if (k++ % 2 === 0) { const h = th.frame(world, { state: 'drive', prompt: null }), g = go ? h.go : 0, auto = h.touch && !g; inp = q({ steer: h.touch ? sliderSteer(h.steer) : 0, throttle: g ? 1 : auto ? cruiseThrottle(world.car, VERSUS.CRUISE) : 0, brake: 0, handbrake: h.hb }); } return inp; }; };
if (ONLY.includes('2')) {
  const crowdOf = Array.from({ length: CROWD }, (_, i) => i + 1), crowd = (T, go, o) => crowdOf.map(s => run(T, s, stranger(s, go), o));
  /* the same strangers from the same starts, with the boost and without: the pairs' median, their mean, and how far a mean of that many could be out by chance */
  const compare = (on, off) => { const d = on.map((r, k) => r.contacts - off[k].contacts), m = mean(d), se = Math.sqrt(mean(d.map(x => (x - m) ** 2)) / d.length); return { pair: median(d), more: m, se, ok: median(d) <= 0 && m <= Math.max(2 * se, mean(off.map(r => r.contacts)) / 16) }; };
  let sum = 0, all = 0;
  for (const T of tracks) for (const go of [false, true]) {
    const on = crowd(T, go), off = crowd(T, go, { boost: false }), x = compare(on, off), w = r => +mean(r.map(y => y.contacts)).toFixed(1);
    sum += x.more; all += w(off);
    const row = { track: T.index + 1, hands: go ? 'holds GO' : 'the slider alone', seconds: +median(on.map(r => r.t)).toFixed(1), slowest: +Math.max(...on.map(r => r.t)).toFixed(0), walls: { on: w(on), off: w(off), pair: x.pair, more: +x.more.toFixed(2), se: +x.se.toFixed(2) }, boost: +mean(on.map(r => r.spent)).toFixed(1), put: on.reduce((a, r) => a + r.put, 0) };
    out.newcomers.push(row);
    say(on.every(r => r.home) && row.seconds >= 45 && row.seconds <= 80 && x.ok, 'a newcomer on track ' + row.track + ', ' + row.hands + ', ' + CROWD + ' starts: home in ' + row.seconds + ' s (slowest ' + row.slowest + '), walls ' + row.walls.on + ' a run with the boost, ' + row.walls.off + ' without; pair by pair ' + x.pair + ' in the median, ' + (x.more >= 0 ? '+' : '') + x.more.toFixed(2) + ' in the mean (chance alone is within ' + (2 * x.se).toFixed(2) + '); ' + row.boost + ' s of boost from the odd slide');
  }
  out.newcomerSum = { more: +(sum / tracks.length / 2).toFixed(2), of: +(all / tracks.length / 2).toFixed(1) };
  say(tracks.length < SET.length || sum <= all / 50, 'over the set: ' + (sum >= 0 ? '+' : '') + (sum / tracks.length / 2).toFixed(2) + ' walls a run on ' + (all / tracks.length / 2).toFixed(1));
  /* the known answers: a boost that any twitch fills, and track 13, left out of the set for this */
  const T0 = tracks[Math.min(1, tracks.length - 1)], loose = compare(crowd(T0, false, { numbers: { PER_CORNER: 8, SLIDE_MIN: 0, STOP_T: 0, STOP_M: 0, START_T: 0.3, START_M: 8, NOSE: 40 } }), crowd(T0, false, { boost: false }));
  say(!loose.ok, 'known answer: a boost any twitch fills, that runs on into the bend, puts a newcomer on track ' + (T0.index + 1) + ' into ' + loose.more.toFixed(1) + ' more walls a run: ' + (loose.ok ? 'MISSED' : 'CAUGHT'));
}

/* ---- 3 ---- */
if (ONLY.includes('3')) for (const T of tracks) {
  const flat = { VMAX: 200, ENTRY: 200, AY_MAX: 400, HB_OVER: 500, OUTSIDE: 0 };
  const line = t => { const p = createPlayer(t, 'grip', { ...NUMBERS[T.index].grip, ...flat }, null); return w => q(p.input(w)); };
  const clear = (t, w, m) => { const n = t.centre.length, i = w.centreIndex; for (let k = 0; k < m / 2; k++) if (Math.abs(Math.atan2(Math.sin(t.centre[(i + k + 2) % n].heading - t.centre[(i + k) % n].heading), Math.cos(t.centre[(i + k + 2) % n].heading - t.centre[(i + k) % n].heading))) > 4 / 150) return false; return true; };
  const cheats = {
    'flat out at everything': line,
    'flat out, wiggling on BRAKE down the straights': t => { const f = line(t); let k = 0; return w => { k++; const i = f(w); return clear(t, w, 20) && w.car.speed > 15 ? { ...i, steer: Math.floor(k / 60) % 2 ? 1 : -1, handbrake: k % 60 < 30 ? 1 : 0 } : i; }; },
    'sliding the wrong way round the bends': t => { const f = line(t); let k = 0; return w => { k++; const i = f(w); if (clear(t, w, 12)) return i; const n = t.centre.length, j = w.centreIndex, d = t.centre[(j + 3) % n].heading - t.centre[j].heading, dir = Math.atan2(Math.sin(d), Math.cos(d)) > 0 ? 1 : -1; return k % 240 < 40 ? { ...i, steer: dir, handbrake: 1 } : i; }; },
  };
  const good = seeds.slice(0, 8).map(s => run(T, s, player('slide', T.index))), tGood = median(good.map(r => r.t)), row = { track: T.index + 1, good: { t: +tGood.toFixed(1), earned: +mean(good.map(r => r.earned)).toFixed(1) }, cheats: {} };
  for (const [what, f] of Object.entries(cheats)) {
    const r = seeds.slice(0, 8).map(s => run(T, s, f)), t = median(r.map(x => x.t)), e = mean(r.map(x => x.earned)); row.cheats[what] = { t: +t.toFixed(1), earned: +e.toFixed(2) };
    say(t > tGood + 1.5, 'track ' + row.track + ', ' + what + ': ' + t.toFixed(1) + ' s against ' + tGood.toFixed(1) + ' driven well, ' + e.toFixed(1) + ' s of boost earned against ' + row.good.earned);
  }
  const d = run(T, 1, () => () => ({ steer: 1, throttle: 1, brake: 0, handbrake: 1 }), { most: 20 }); row.donut = +d.earned.toFixed(2); say(d.earned < 0.5, 'track ' + row.track + ', 20 s of donuts on the grid earns ' + d.earned.toFixed(2) + ' s of boost');
  out.cheats.push(row);
}

/* ---- known answers ---- */
if (ONLY.includes('1')) {
  const T = tracks[0], none = run(T, 1, player('slide', T.index), { numbers: { PER_CORNER: 0 } }); say(none.earned === 0 && none.spent === 0, 'known answer: with nothing earned a corner the boost never pushes');
  const career = versusTune({ VEHICLE: { TURN_GRIP_MAX: TURN.VEHICLE.TURN_GRIP_MAX }, ASSIST: { DRIFT_CRUISE: 24, DRIFT_SCRUB: 9, DRIFT_CARVE: FIRST.ASSIST.DRIFT_CARVE } });
  const g = median(seeds.slice(0, 5).map(s => run(T, s, player('grip', T.index), { tune: career }).t)), s = median(seeds.slice(0, 5).map(x => run(T, x, player('slide', T.index), { tune: career }).t));
  out.career = { grip: +g.toFixed(1), slide: +s.toFixed(1) }; say(g - s < 1.5, 'known answer: in the career\'s own car, with the same boost, the sliding driver is ' + (g - s).toFixed(1) + ' s ahead on track ' + (T.index + 1) + ', which misses the bar: ' + (g - s < 1.5 ? 'CAUGHT' : 'MISSED'));
}
const f = path.resolve(here, '..', '..', '..', 'review', 'versus', 'boost.json'); if (ONLY === '123' && tracks.length === SET.length) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(out, null, 1)); }
console.log(fails ? '\n' + fails + ' failed' : '\nall passed');
process.exit(fails ? 1 : 0);
