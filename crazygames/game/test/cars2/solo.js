/* MEASURE 2, ON EVERY CAREER TRACK (briefs/ALL-CARS.md: "no car loses
   more than 5 per cent of its points or 2 per cent of its time on any
   career track"). The strong look-ahead driver with a player's hands
   (lib.js solo) drives each career track alone over the career's laps,
   in each car plain and fully upgraded, on 'old' (main's), 'new' (round
   2's handling on Easy, ?cars=2) and 'pads' (that on the slider). On
   each handling he drives every driving in lib.js candidates(), then
   --random drawn from the driver's ranges and --search near the most
   points (the same draws on every handling: expert.js says why), and
   keeps his best: the most points and the best time among clean runs
   (finished, no put back, a player's hands). The bar: on every track,
   the most points no more than 5 per cent under main's and the best
   time no more than 2 per cent over.
   Known answer: the fastback with HOLD_CRUISE forced to 12 m/s (--known)
   reads as a loss of time.

   node game/test/cars2/solo.js [--configs a,b] [--tracks 0,1,..] [--handlings old,new,pads] [--extra '{"fastback":{...}}'] [--known] [--out name]
   writes review/cars2/solo[-<out>].json */
import * as C from './lib.js';
import { CAREER } from '../../src/loop/modes.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const FITTED = args.includes('--fitted');   // also the drivings searched on main's handling for one track (PLAYERS.AT, the rivals' own): biased towards main's, kept to show it
const KNOWN = args.includes('--known');
const CONFIGS = arg('--configs', KNOWN ? 'fastback full' : C.CONFIGS.filter(c => c.car !== 'starter').map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const TRACKS = arg('--tracks', KNOWN ? '0,8,20' : CAREER.map((_, i) => i).join(',')).split(',').map(Number);
const HANDLINGS = arg('--handlings', KNOWN ? 'old,new' : 'old,new,pads').split(',');
const EXTRA = JSON.parse(arg('--extra', KNOWN ? '{"fastback":{"VEHICLE":{"HOLD_CRUISE":12}}}' : '{}'));
const OUT = arg('--out', KNOWN ? 'known' : null);
export const SOLO = { POINTS: 0.05, TIME: 0.02 };

const RANDOM = +arg('--random', 12), SEARCH = +arg('--search', 12);
const RANGES = { SLIDE_GAIN: [0.15, 1.5], PROGRESS: [15, 140], KEEP: [0, 1500], ANGLE_CAP: [25, 55], EDGE_SAFE: [0.8, 3], EDGE_COST: [200, 3000], ENTRY: [16, 29], VMAX: [24, 34], CHAIN_KEEP: [0, 4000], CHAIN_MARGIN: [0, 0.6], AY_MAX: [5, 9], OUTSIDE: [0, 0.8], SETUP: [15, 80], WINDOW_PRE: [0, 30], WINDOW_POST: [-10, 20], LINK: [0, 60], HB_TIME: [0.1, 0.5], HB_OVER: [0.5, 6], HB_STEER: [0.05, 0.5] };   // as expert.js
const round = (k, v) => /KEEP|COST|PROGRESS/.test(k) ? Math.round(v) : +v.toFixed(3);
function best(index, tune) {
  const rows = C.candidates(index, FITTED).map(c => ({ name: c.name, drive: c.drive, ...C.solo(index, tune, c.drive) }));
  let rs = 2000 + index;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let k = 0; k < RANDOM; k++) { const drive = {}; for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; drive[key] = round(key, a + (b - a) * rnd()); } rows.push({ name: 'random ' + k, drive, ...C.solo(index, tune, drive) }); }
  for (let k = 0; k < SEARCH; k++) {
    const ok0 = rows.filter(C.clean), top = ok0.length ? ok0.reduce((a, b) => (b.total > a.total ? b : a)) : rows[0], drive = Object.assign({}, top.drive);
    for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; if (rnd() < 0.3) { const cur = drive[key] !== undefined ? drive[key] : C.RIVAL_DRIVE[key]; drive[key] = round(key, Math.max(a, Math.min(b, cur + (rnd() - 0.5) * (b - a) * 0.25))); } }
    rows.push({ name: 'near ' + top.name, drive, ...C.solo(index, tune, drive) });
  }
  const ok = rows.filter(C.clean);
  const most = ok.length ? ok.reduce((a, b) => (b.total > a.total ? b : a)) : null, fastest = ok.length ? ok.reduce((a, b) => (b.seconds < a.seconds ? b : a)) : null;
  return { most: most && { name: most.name, total: most.total, seconds: most.seconds, wallHits: most.wallHits }, fastest: fastest && { name: fastest.name, total: fastest.total, seconds: fastest.seconds, wallHits: fastest.wallHits }, clean: ok.length, tried: rows.length };
}

const out = { random: RANDOM, search: SEARCH, extra: EXTRA, handlings: HANDLINGS, bars: SOLO, results: {} };
const file = 'solo' + (OUT ? '-' + OUT : '') + '.json';
const t0 = Date.now();
for (const cfg of CONFIGS) {
  out.results[cfg.label] = {};
  for (const i of TRACKS) {
    const per = {};
    for (const h of HANDLINGS) per[h] = best(i, C.tuneOf(cfg.car, cfg.up, h, h === 'old' ? null : EXTRA[cfg.car]));
    const o = per.old;
    for (const h of HANDLINGS.filter(x => x !== 'old')) {
      const n = per[h];
      n.points = o.most && n.most ? +((n.most.total / o.most.total - 1) * 100).toFixed(1) : null;
      n.time = o.fastest && n.fastest ? +((n.fastest.seconds / o.fastest.seconds - 1) * 100).toFixed(1) : null;
      n.pass = !!n.most && (n.points === null || n.points >= -SOLO.POINTS * 100) && (n.time === null || n.time <= SOLO.TIME * 100);
    }
    out.results[cfg.label][i] = per;
    console.log(cfg.label.padEnd(16) + ('track ' + (i + 1)).padEnd(9) + 'old ' + (o.most ? o.most.total + ' pts, ' + o.fastest.seconds + ' s' : 'none clean') + HANDLINGS.filter(x => x !== 'old').map(h => '  ' + h + ' ' + (per[h].most ? per[h].most.total + ' pts (' + per[h].points + ' %), ' + per[h].fastest.seconds + ' s (' + per[h].time + ' %)' : 'none clean') + (per[h].pass ? '' : ' FAIL')).join('') + '  (' + Math.round((Date.now() - t0) / 1000) + ' s)');
    C.writeJson(file, out);
  }
}
const rows = [];
for (const [label, per] of Object.entries(out.results)) for (const [i, p] of Object.entries(per)) for (const h of HANDLINGS.filter(x => x !== 'old')) rows.push({ car: label, track: +i, h, ...p[h] });
out.summary = {};
for (const cfg of CONFIGS) for (const h of HANDLINGS.filter(x => x !== 'old')) {
  const r = rows.filter(x => x.car === cfg.label && x.h === h);
  out.summary[cfg.label + ' ' + h] = { failed: r.filter(x => !x.pass).map(x => x.track + 1), worstPoints: Math.min(...r.map(x => x.points ?? 0)), worstTime: Math.max(...r.map(x => x.time ?? 0)) };
}
C.writeJson(file, out);
console.log('\n== per car: tracks failing the bars (points down more than 5 %, time up more than 2 %), worst points and time');
for (const [k, s] of Object.entries(out.summary)) console.log('  ' + k.padEnd(22) + 'failed on ' + (s.failed.length ? s.failed.join(', ') : 'none') + '; worst points ' + s.worstPoints + ' %, worst time ' + s.worstTime + ' %');
if (KNOWN) C.say(rows.some(r => r.time > SOLO.TIME * 100), 'known answer: the fastback with a cruise forced to 12 m/s reads as a loss of time: ' + rows.map(r => 'track ' + (r.track + 1) + ' ' + r.time + ' %').join(', '));
else for (const [k, s] of Object.entries(out.summary)) C.say(!s.failed.length, 'solo ' + k + ' on every career track');
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
