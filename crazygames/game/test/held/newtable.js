/* MEASURE 2'S TABLE (briefs/HELD-TURN.md): the newcomers' numbers from
   newcomer.js's four parts (review/held/newcomer-<variant>-<context>.json:
   'off', main's handling, and 'on', the variant), beside the first
   attempt's own 'on' run of the same strangers (review/cars2/
   newcomer-carve.json, FIRST and the carve, as it was measured), with
   the medians the bar reads and the totals over the ten runs (a median
   of counts this small moves with one run).
   The bar, as cars2/newcomer.js applies it: put backs and camera cuts
   no more than the starter's (median), and every number no worse than
   the same car without the switch (median); seconds are reported only.

   node game/test/held/newtable.js --variant v   writes review/held/newcomers-<variant>.json */
import fs from 'node:fs';
import path from 'node:path';
import * as C from '../cars2/lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const VARIANT = arg('--variant', 'c05k');
const DIR = path.join(C.root, 'review', 'held');
const CTX = ['t0', 't8', 't20', 'park'];
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const first = read(path.join(C.root, 'review', 'cars2', 'newcomer-carve.json'));
const TRACK = [['contactsPerLap', 1], ['hardPerLap', 1], ['putBack', 1], ['cameraCuts', 1], ['spins', 1], ['stars', -1]];
const PARK = [['contacts', 1], ['hard', 1], ['spins', 1], ['putBack', 1], ['levels', -1], ['coins', -1]];
/* the medians as the probe takes them: first/measure.js summarise on a track (the upper of the middle two), cars2/newcomer.js parkSummary in the park (the lower) */
let PARK_CTX = false;
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[PARK_CTX ? Math.floor((s.length - 1) / 2) : Math.floor(s.length / 2)]; };
const sum = a => +a.reduce((x, y) => x + y, 0).toFixed(2);
const stat = (runs, k) => { const v = runs.map(r => k === 'stars' ? (r.stars >= 1 ? 1 : 0) : r[k]); return { median: k === 'stars' ? sum(v) : med(v), total: sum(v) }; };

const out = { variant: VARIANT, rows: [] };
for (const ctx of CTX) {
  const F = read(path.join(DIR, 'newcomer-' + VARIANT + '-' + ctx + '.json'));
  if (!F) continue;
  const keys = ctx === 'park' ? PARK : TRACK;
  PARK_CTX = ctx === 'park';
  const starter = F.results.starter && F.results.starter.on[ctx].runs;
  console.log('\n== ' + ctx + ': median [total of ten] off | first attempt | ' + VARIANT + (ctx === 'park' ? '' : '; stars: runs with a star'));
  for (const [label, R] of Object.entries(F.results)) {
    if (label === 'starter') { console.log('  starter         ' + keys.map(([k]) => k + ' ' + stat(starter, k).median + ' [' + stat(starter, k).total + ']').join('  ')); continue; }
    const off = R.off[ctx].runs, on = R.on[ctx].runs, fa = first && first.results[label] && first.results[label].on && first.results[label].on[ctx] && first.results[label].on[ctx].runs;
    const row = { car: label, ctx, cells: {} };
    for (const [k, dir] of keys) {
      const a = stat(off, k), b = fa ? stat(fa, k) : null, c = stat(on, k);
      row.cells[k] = { off: a, first: b, on: c, worseThanOff: dir > 0 ? c.median > a.median : c.median < a.median, worseTotal: dir > 0 ? c.total > a.total : c.total < a.total, worseThanFirst: b ? (dir > 0 ? c.median > b.median : c.median < b.median) : null };
    }
    row.overStarter = ['putBack', 'cameraCuts'].filter(k => row.cells[k] && row.cells[k].on.median > stat(starter, k).median);
    row.worse = keys.map(([k]) => k).filter(k => row.cells[k].worseThanOff);
    row.worseTotal = keys.map(([k]) => k).filter(k => row.cells[k].worseTotal);
    row.worseThanFirst = keys.map(([k]) => k).filter(k => row.cells[k].worseThanFirst);
    row.pass = !row.worse.length && !row.overStarter.length;
    /* the first attempt's run, judged by the same bar */
    if (fa) { row.firstWorse = keys.filter(([k, dir]) => { const x = row.cells[k]; return dir > 0 ? x.first.median > x.off.median : x.first.median < x.off.median; }).map(([k]) => k); row.firstOverStarter = ['putBack', 'cameraCuts'].filter(k => row.cells[k] && row.cells[k].first.median > stat(starter, k).median); row.firstPass = !row.firstWorse.length && !row.firstOverStarter.length; }
    out.rows.push(row);
    console.log('  ' + (row.pass ? 'pass ' : 'FAIL ') + '(first attempt ' + (row.firstPass === undefined ? '-' : row.firstPass ? 'pass' : 'FAIL') + ') ' + label.padEnd(16) + keys.map(([k]) => { const x = row.cells[k]; return k + ' ' + x.off.median + ' | ' + (x.first ? x.first.median : '-') + ' | ' + x.on.median + ' [' + x.off.total + ' | ' + (x.first ? x.first.total : '-') + ' | ' + x.on.total + ']'; }).join('  ') + (row.worse.length ? '  worse than off (median): ' + row.worse.join(', ') : '') + (row.overStarter.length ? '  over the starter: ' + row.overStarter.join(', ') : '') + (row.worseThanFirst.length ? '  worse than the first attempt (median): ' + row.worseThanFirst.join(', ') : ''));
  }
}
C.writeJson(path.join(DIR, 'newcomers-' + VARIANT + '.json'), out);
