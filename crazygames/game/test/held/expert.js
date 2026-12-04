/* MEASURE 3, THE EXPERT (briefs/HELD-TURN.md). cars2/expert.js's race,
   unchanged (lib.js race: the strong look-ahead driver with a player's
   hands racing each rival on his own track over his laps, keeping his
   best of the generic drivings, --random drawn and --search near the
   best), run for a variant of the held turn (variants.js) on 'new'
   (Easy) and 'pads' (the slider), and on 'old' (main's handling, no
   switch) as the reference. Each combination of a seed and a search
   method is one run of this probe:
     method 'generic'  the four generic drivings, the random draws and
                       the search (cars2/expert.js's default)
     method 'fitted'   also the drivings searched on main's handling for
                       one track (PLAYERS.AT and every rival's own,
                       cars2/expert.js --fitted)
   'old' does not depend on the variant, so it is written once per seed
   and method (expert-old-<method>-s<seed>.json) and read back after.

   The bar (bar.js reads these files): no win over a rival on main turns
   into a loss, in any seed and method; and the best time no slower than
   main's own spread on that track.

   node game/test/held/expert.js --variant v [--configs "fastback full,..."] [--rivals r6,r4] [--handlings new,pads] [--seed 0] [--method generic|fitted] [--search 16] [--random 16]
   writes review/held/expert-<variant>-<method>-s<seed>.json (and expert-old-... when handlings has old) */
import fs from 'node:fs';
import path from 'node:path';
import * as C from '../cars2/lib.js';
import { rivalById } from '../../src/rivals/roster.js';
import { variantFor } from './variants.js';

export const HELD_DIR = path.join(C.root, 'review', 'held');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const VARIANT = arg('--variant', 'shipped');
const METHOD = arg('--method', 'generic'), FITTED = METHOD === 'fitted';
const CONFIGS = arg('--configs', C.CONFIGS.filter(c => c.car !== 'starter').map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const RIVAL_IDS = arg('--rivals', C.RIVALS.map(r => r.id).join(',')).split(',');
const HANDLINGS = arg('--handlings', 'new,pads').split(',');
const SEARCH = +arg('--search', 16), RANDOM = +arg('--random', 16), SEED = +arg('--seed', 0);

const LOCAL = 0.3, STEP_SHARE = 0.25;
const RANGES = { SLIDE_GAIN: [0.15, 1.5], PROGRESS: [15, 140], KEEP: [0, 1500], ANGLE_CAP: [25, 55], EDGE_SAFE: [0.8, 3], EDGE_COST: [200, 3000], ENTRY: [16, 29], VMAX: [24, 34], CHAIN_KEEP: [0, 4000], CHAIN_MARGIN: [0, 0.6], AY_MAX: [5, 9], OUTSIDE: [0, 0.8], SETUP: [15, 80], WINDOW_PRE: [0, 30], WINDOW_POST: [-10, 20], LINK: [0, 60], HB_TIME: [0.1, 0.5], HB_OVER: [0.5, 6], HB_STEER: [0.05, 0.5] };   // cars2/expert.js's
const round = (k, v) => /KEEP|COST|PROGRESS/.test(k) ? Math.round(v) : +v.toFixed(3);
const mark = r => C.clean(r) ? r.margin : -1e9;

/* cars2/expert.js's expert(), with the variant's layer */
export function expert(def, cfg, h, rec, variant, o) {
  const extra = h === 'old' ? null : variantFor(variant, cfg.car);
  const tune = C.tuneOf(cfg.car, cfg.up, h, extra);
  const rows = [];
  let best = null;
  const tryDrive = (name, drive) => { const r = C.race(def, tune, drive, rec); const row = { name, drive, ...r }; rows.push(row); if (!best || mark(r) > mark(best)) best = row; return row; };
  for (const c of C.candidates(def.track, o.fitted)) tryDrive(c.name, c.drive);
  let rs = 1000 + def.track + o.seed;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  for (let k = 0; k < o.random; k++) { const drive = {}; for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; drive[key] = round(key, a + (b - a) * rnd()); } tryDrive('random ' + k, drive); }
  for (let k = 0; k < o.search; k++) {
    const drive = Object.assign({}, best.drive);
    for (const key of Object.keys(RANGES)) { const [a, b] = RANGES[key]; if (rnd() < LOCAL) { const cur = drive[key] !== undefined ? drive[key] : C.RIVAL_DRIVE[key]; drive[key] = round(key, Math.max(a, Math.min(b, cur + (rnd() - 0.5) * (b - a) * STEP_SHARE))); } }
    tryDrive('near ' + best.name + ' ' + k, drive);
  }
  const ok = rows.filter(C.clean);
  const most = ok.length ? ok.reduce((a, b) => (b.total > a.total ? b : a)) : null, fastest = ok.length ? ok.reduce((a, b) => (b.seconds < a.seconds ? b : a)) : null;
  const slim = r => r && { name: r.name, total: r.total, rival: r.rival, seconds: r.seconds, rivalSeconds: r.rivalSeconds, won: r.won, margin: r.margin, wallHits: r.wallHits, hard: r.hard, respawns: r.respawns, parts: r.parts };
  return { best: slim(C.clean(best) ? best : null), most: slim(most), fastest: slim(fastest), clean: ok.length, tried: rows.length, bestDrive: best.drive };
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  fs.mkdirSync(HELD_DIR, { recursive: true });
  const o = { seed: SEED, fitted: FITTED, search: SEARCH, random: RANDOM };
  const name = v => 'expert-' + v + '-' + METHOD + '-s' + SEED + '.json';
  /* read again before each write, so two of these running at once (one per core) each add their own rows */
  const load = v => { const f = path.join(HELD_DIR, name(v)); try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { variant: v, method: METHOD, seed: SEED, search: SEARCH, random: RANDOM, results: {} }; } };
  const t0 = Date.now();
  for (const id of RIVAL_IDS) {
    const def = rivalById(id), rec = C.recordRival(def);
    for (const cfg of CONFIGS) {
      const line = [];
      for (const h of HANDLINGS) {
        const v = h === 'old' ? 'old' : VARIANT;
        { const F0 = load(v); if (F0.results[id] && F0.results[id].cars[cfg.label] && F0.results[id].cars[cfg.label][h]) { line.push(h + ': kept'); continue; } }   // a run stopped part way goes on where it stopped
        const r = expert(def, cfg, h, rec, VARIANT, o), F = load(v);
        F.results[id] = F.results[id] || { rival: def.name, track: def.track, laps: rec.laps, his: { points: rec.points, seconds: +rec.seconds.toFixed(2), hash: rec.hash }, cars: {} };
        F.results[id].cars[cfg.label] = F.results[id].cars[cfg.label] || {};
        F.results[id].cars[cfg.label][h] = r;
        C.writeJson(path.join(HELD_DIR, name(v)), F);
        const b = r.best;
        line.push(h + ': ' + (b ? (b.won ? 'WIN ' : 'loss ') + b.total + ' v ' + b.rival + ' ' + b.seconds + ' s' : 'none clean') + ' | fastest ' + (r.fastest ? r.fastest.seconds : '-'));
      }
      console.log(def.name.padEnd(8) + cfg.label.padEnd(16) + line.join('   ') + '   (' + Math.round((Date.now() - t0) / 1000) + ' s)');
    }
  }
}
