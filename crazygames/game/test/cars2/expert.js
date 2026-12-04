/* MEASURE 2, THE EXPERT DOES NOT LOSE (briefs/ALL-CARS.md). The strong
   look-ahead driver held to a player's hands (rivals/driver.js with
   HANDS 1, seeing the rival and keeping clear, as ladder3/ruler.js
   strongRace does) races each rival on his own track over his laps, in
   each car, plain and fully upgraded, on three handlings (lib.js
   tuneOf): 'old' (main's, without the switch), 'new' (round 2's on
   Easy, with ?cars=2) and 'pads' (that on the slider and pedals, as a
   phone drives it). He is an expert, so on each handling he drives his
   best: every driving in lib.js candidates(), then --random drivings
   drawn from the look-ahead driver's ranges and --search near the best
   (the same random draws on every handling, from a seed), each a race.
   The search matters: the candidates' drivings searched for a track
   (PLAYERS.AT, each rival's own) were searched on main's handling, and
   on Sarrow's track the two that scored most there score a quarter of
   it on round 2's handling while every other driving does as well or
   better, so without a search of its own the new handling is judged by
   drivings fitted to the old one; the best is the one with the widest margin over the
   rival among clean runs (finished, no put back, a player's hands).
   Also kept: his most points and his best time among clean runs.

   The bar (the brief): in the cars and upgrades the author beat each
   rival in (CLAUDE.md, 13 to 15 November: the fastback and the drift
   build fully upgraded, all six; the tourer for Varsk), no win turns
   into a loss; and no car loses more than 5 per cent of its points or 2
   per cent of its time (solo.js does the same on every career track).
   Known answer: the fastback with HOLD_CRUISE forced to 12 m/s (--known)
   reads as a loss of time.

   node game/test/cars2/expert.js [--configs "fastback full,driftbuild full"] [--rivals r1,r3] [--handlings old,new,pads] [--search 8] [--extra '{"fastback":{"VEHICLE":{...}}}'] [--known] [--out name]
   writes review/cars2/expert[-<out>].json */
import * as C from './lib.js';
import { rivalById } from '../../src/rivals/roster.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const FITTED = args.includes('--fitted');   // also the drivings searched on main's handling for one track (PLAYERS.AT, the rivals' own): biased towards main's, kept to show it
const CONFIGS = arg('--configs', C.CONFIGS.map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const RIVAL_IDS = arg('--rivals', C.RIVALS.map(r => r.id).join(',')).split(',');
const KNOWN = args.includes('--known');
const HANDLINGS = arg('--handlings', KNOWN ? 'old,new' : 'old,new,pads').split(',');
const SEARCH = +arg('--search', 16), RANDOM = +arg('--random', 16), SEED = +arg('--seed', 0);   // --seed: other random draws, for the search's own spread
const EXTRA = JSON.parse(arg('--extra', KNOWN ? '{"fastback":{"VEHICLE":{"HOLD_CRUISE":12}}}' : '{}'));   // per car numbers over the new handling: trials, and the known answer
const OUT = arg('--out', KNOWN ? 'known' : null);

const LOCAL = 0.3, STEP_SHARE = 0.25;
const RANGES = { SLIDE_GAIN: [0.15, 1.5], PROGRESS: [15, 140], KEEP: [0, 1500], ANGLE_CAP: [25, 55], EDGE_SAFE: [0.8, 3], EDGE_COST: [200, 3000], ENTRY: [16, 29], VMAX: [24, 34], CHAIN_KEEP: [0, 4000], CHAIN_MARGIN: [0, 0.6], AY_MAX: [5, 9], OUTSIDE: [0, 0.8], SETUP: [15, 80], WINDOW_PRE: [0, 30], WINDOW_POST: [-10, 20], LINK: [0, 60], HB_TIME: [0.1, 0.5], HB_OVER: [0.5, 6], HB_STEER: [0.05, 0.5] };   // rivals/search.js RANGES with a player's brake, as ladder3/ruler.js searches the strong driver
const round = (k, v) => /KEEP|COST|PROGRESS/.test(k) ? Math.round(v) : +v.toFixed(3);
const mark = r => C.clean(r) ? r.margin : -1e9;

function expert(def, cfg, h, rec) {
  const extra = EXTRA[cfg.car] || null;
  const tune = C.tuneOf(cfg.car, cfg.up, h, h === 'old' ? null : extra);
  const rows = [];
  let best = null;
  const tryDrive = (name, drive) => { const r = C.race(def, tune, drive, rec); const row = { name, drive, ...r }; rows.push(row); if (!best || mark(r) > mark(best)) best = row; return row; };
  for (const c of C.candidates(def.track, FITTED)) tryDrive(c.name, c.drive);
  /* random drivings, then near the best: the same random draws on every handling */
  let rs = 1000 + def.track + SEED;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let k = 0; k < RANDOM; k++) { const drive = {}; for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; drive[key] = round(key, a + (b - a) * rnd()); } tryDrive('random ' + k, drive); }
  for (let k = 0; k < SEARCH; k++) {
    const drive = Object.assign({}, best.drive);
    for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; if (rnd() < LOCAL) { const cur = drive[key] !== undefined ? drive[key] : C.RIVAL_DRIVE[key]; drive[key] = round(key, Math.max(a, Math.min(b, cur + (rnd() - 0.5) * (b - a) * STEP_SHARE))); } }
    tryDrive('near ' + best.name + ' ' + k, drive);
  }
  const ok = rows.filter(C.clean);
  const most = ok.length ? ok.reduce((a, b) => (b.total > a.total ? b : a)) : null, fastest = ok.length ? ok.reduce((a, b) => (b.seconds < a.seconds ? b : a)) : null;
  const slim = r => r && { name: r.name, total: r.total, rival: r.rival, seconds: r.seconds, rivalSeconds: r.rivalSeconds, won: r.won, margin: r.margin, wallHits: r.wallHits, hard: r.hard, respawns: r.respawns, parts: r.parts };
  return { best: slim(C.clean(best) ? best : null), most: slim(most), fastest: slim(fastest), clean: ok.length, tried: rows.length, bestDrive: best.drive, rows: rows.map(r => ({ name: r.name, total: r.total, seconds: r.seconds, won: r.won, margin: r.margin, ok: C.clean(r), wall: r.wallHits, respawns: r.respawns })) };
}

const out = { search: SEARCH, random: RANDOM, seed: SEED, extra: EXTRA, handlings: HANDLINGS, results: {} };
const t0 = Date.now();
for (const id of RIVAL_IDS) {
  const def = rivalById(id), rec = C.recordRival(def);
  out.results[id] = { rival: def.name, track: def.track, laps: rec.laps, his: { points: rec.points, seconds: +rec.seconds.toFixed(2), hash: rec.hash }, cars: {} };
  for (const cfg of CONFIGS) {
    const per = {};
    for (const h of HANDLINGS) per[h] = expert(def, cfg, h, rec);
    out.results[id].cars[cfg.label] = per;
    const f = x => x ? (x.won ? 'WIN ' : 'loss ') + x.total + ' v ' + x.rival + ' ' + x.seconds + ' s' : 'none clean';
    console.log(def.name.padEnd(8) + cfg.label.padEnd(16) + HANDLINGS.map(h => h + ': ' + f(per[h].best) + ' | most ' + (per[h].most ? per[h].most.total : '-') + ' | fastest ' + (per[h].fastest ? per[h].fastest.seconds : '-')).join('   ') + '   (' + Math.round((Date.now() - t0) / 1000) + ' s)');
    C.writeJson('expert' + (OUT ? '-' + OUT : '') + '.json', out);
  }
}

/* the bars */
const BAR_CARS = { r1: ['fastback full', 'driftbuild full'], r2: ['fastback full', 'driftbuild full'], r3: ['fastback full', 'driftbuild full', 'tourer', 'tourer full'], r4: ['fastback full', 'driftbuild full'], r5: ['fastback full', 'driftbuild full'], r6: ['fastback full', 'driftbuild full'] };
const verdicts = [];
for (const id of Object.keys(out.results)) for (const [label, per] of Object.entries(out.results[id].cars)) {
  const o = per.old;
  for (const h of HANDLINGS.filter(x => x !== 'old')) {
    const n = per[h];
    if (!o.best && !o.most) continue;
    const flip = !!(o.best && o.best.won) && !(n.best && n.best.won);
    const pts = o.most && n.most ? n.most.total / o.most.total - 1 : null, time = o.fastest && n.fastest ? n.fastest.seconds / o.fastest.seconds - 1 : null;
    const v = { rival: id, car: label, handling: h, barCar: (BAR_CARS[id] || []).includes(label), flip, points: pts === null ? null : +(pts * 100).toFixed(1), time: time === null ? null : +(time * 100).toFixed(1), noClean: !n.best };
    v.pass = !(v.barCar && v.flip) && !(pts !== null && pts < -0.05) && !(time !== null && time > 0.02) && !(v.noClean && o.best);
    verdicts.push(v);
  }
}
out.verdicts = verdicts;
C.writeJson('expert' + (OUT ? '-' + OUT : '') + '.json', out);
console.log('\n== the bars: a win in a car the author won in does not turn into a loss; points no more than 5 per cent down, time no more than 2 per cent up (most points and best time, clean runs)');
for (const v of verdicts) console.log((v.pass ? 'pass ' : 'FAIL ') + (v.rival + ' ' + v.car + ' ' + v.handling).padEnd(30) + (v.barCar ? (v.flip ? 'win turned into a loss' : 'result held') : 'not a bar car').padEnd(24) + 'points ' + v.points + ' %, time ' + v.time + ' %' + (v.noClean ? ', no clean run' : ''));
if (KNOWN) {
  const fb = verdicts.filter(v => v.car.startsWith('fastback'));
  C.say(fb.some(v => v.time !== null && v.time > 2), 'known answer: the fastback with a cruise forced to 12 m/s reads as a loss of time: ' + fb.map(v => v.rival + ' ' + v.car + ' ' + v.time + ' %').join(', '));
} else for (const v of verdicts) C.say(v.pass, 'expert ' + v.rival + ' ' + v.car + ' ' + v.handling);
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
