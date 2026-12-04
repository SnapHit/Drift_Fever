/* MEASURE 3'S BAR (briefs/HELD-TURN.md), read from expert.js's files:
   review/held/expert-<old|variant>-<method>-s<seed>.json for seeds 0
   and 7 and the methods generic and fitted (four runs of each).

   Per rival, car and handling ('new', Easy; 'pads', the slider):
     flips   the runs (a seed and a method) in which the expert beats
             the rival on main's handling and does not on the variant.
             The bar: none, in any run (the brief: "no win over a
             rival turns into a loss ... holding across seeds 0 and 7
             and both search methods"). Also reported: whether a flip
             holds in every run main won (the first attempt's reading).
     time    the expert's best time in each run, and main's spread on
             that track (its slowest and quickest best of the four). The
             bar: the variant's quickest of its four best times no slower
             than main's slowest (the time he can find on it is inside
             the band main's own runs make); also reported, the runs whose
             best time alone is slower than that (the stricter reading).
   Known answer: the first attempt's handling ('first') reads losses to
   Sarrow.

   node game/test/held/bar.js --variant v [--seeds 0,7] [--methods generic,fitted] [--known first]
   writes review/held/bar-<variant>.json */
import fs from 'node:fs';
import path from 'node:path';
import * as C from '../cars2/lib.js';

const DIR = path.join(C.root, 'review', 'held');
const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const VARIANT = arg('--variant', 'shipped');
const SEEDS = arg('--seeds', '0,7').split(',').map(Number), METHODS = arg('--methods', 'generic,fitted').split(',');
const KNOWN = arg('--known', null);
const read = (v, m, s) => { try { return JSON.parse(fs.readFileSync(path.join(DIR, 'expert-' + v + '-' + m + '-s' + s + '.json'), 'utf8')); } catch (e) { return null; } };
const RUNS = []; for (const m of METHODS) for (const s of SEEDS) RUNS.push({ m, s, key: m + ' s' + s });

export function verdicts(variant) {
  const old = Object.fromEntries(RUNS.map(r => [r.key, read('old', r.m, r.s)])), nw = Object.fromEntries(RUNS.map(r => [r.key, read(variant, r.m, r.s)]));
  const out = [];
  const ids = new Set(); for (const r of RUNS) if (nw[r.key]) for (const id of Object.keys(nw[r.key].results)) ids.add(id);
  for (const id of [...ids].sort()) {
    const labels = new Set(); for (const r of RUNS) if (nw[r.key] && nw[r.key].results[id]) for (const l of Object.keys(nw[r.key].results[id].cars)) labels.add(l);
    for (const label of labels) for (const h of ['new', 'pads']) {
      const cell = (F, key) => F[key] && F[key].results[id] && F[key].results[id].cars[label] && F[key].results[id].cars[label][h === 'old' ? 'old' : h];
      const rows = RUNS.map(r => {
        const o = old[r.key] && old[r.key].results[id] && old[r.key].results[id].cars[label] && old[r.key].results[id].cars[label].old;
        const n = cell(nw, r.key);
        if (!o || !n) return null;
        return { run: r.key, mainWon: !!(o.best && o.best.won), won: !!(n.best && n.best.won), main: o.best ? o.best.total : null, his: o.best ? o.best.rival : null, pts: n.best ? n.best.total : null, mainTime: o.fastest ? o.fastest.seconds : null, time: n.fastest ? n.fastest.seconds : null };
      }).filter(Boolean);
      if (!rows.length) continue;
      const flips = rows.filter(r => r.mainWon && !r.won).map(r => r.run);
      const mainWins = rows.filter(r => r.mainWon).length;
      const mt = rows.map(r => r.mainTime).filter(x => x !== null), nt = rows.map(r => r.time).filter(x => x !== null);
      const spread = mt.length ? [Math.min(...mt), Math.max(...mt)] : null;
      const slow = spread ? nt.filter(t => t > spread[1]) : [];
      const v = { rival: id, car: label, handling: h, runs: rows.length, mainWins, wins: rows.filter(r => r.won).length, flips, flipEvery: mainWins > 0 && flips.length === mainWins, spread, times: nt, slower: slow, rows };
      v.slowerBest = nt.length && spread ? Math.min(...nt) > spread[1] : false;
      v.pass = !flips.length && !v.slowerBest && nt.length === rows.length;
      out.push(v);
    }
  }
  return out;
}

const isMain = import.meta.url === 'file://' + process.argv[1];
if (isMain) {
  const show = (variant, vs) => {
    console.log('\n== ' + variant + ': runs ' + RUNS.map(r => r.key).join(', ') + '; main wins / variant wins, flips, best times against main\'s spread');
    for (const v of vs) console.log((v.pass ? 'pass ' : 'FAIL ') + (v.rival + ' ' + v.car + ' ' + (v.handling === 'new' ? 'Easy' : 'slider')).padEnd(28) + ('main won ' + v.mainWins + '/' + v.runs + ', won ' + v.wins + '/' + v.runs).padEnd(24) + (v.flips.length ? 'flips in ' + v.flips.join(', ') + (v.flipEvery ? ' (every run main won)' : '') : 'no flip').padEnd(50) + 'times ' + v.times.join(', ') + ' against ' + (v.spread ? v.spread.join(' to ') : '-') + (v.slowerBest ? ' SLOWER' : v.slower.length ? ' (' + v.slower.length + ' run' + (v.slower.length > 1 ? 's' : '') + ' slower)' : ''));
  };
  const vs = verdicts(VARIANT);
  show(VARIANT, vs);
  const out = { variant: VARIANT, runs: RUNS, verdicts: vs };
  for (const v of vs) C.say(v.pass, 'expert ' + v.rival + ' ' + v.car + ' ' + v.handling);
  if (KNOWN) {
    const ks = verdicts(KNOWN);
    show(KNOWN + ' (known answer)', ks);
    const caught = ks.filter(v => v.rival === 'r6' && v.flips.length);
    out.known = { variant: KNOWN, verdicts: ks, caught: caught.map(v => v.car + ' ' + v.handling) };
    C.say(caught.length > 0, 'known answer: ' + KNOWN + ' reads losses to Sarrow: ' + (caught.map(v => v.car + ' ' + v.handling + ' (' + v.flips.length + ' runs)').join(', ') || 'none'));
  }
  C.writeJson(path.join(DIR, 'bar-' + VARIANT + '.json'), out);
  console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
  process.exit(C.failed() ? 1 : 0);
}
