/* MEASURE 2, ON EVERY CAREER TRACK (briefs/ALL-CARS.md: "no car loses
   more than 5 per cent of its points or 2 per cent of its time on any
   career track"). The strong look-ahead driver with a player's hands
   (lib.js solo) drives each career track alone over the career's laps,
   in each car plain and fully upgraded, on 'old' (main's), 'new' (round
   2's handling on Easy, ?cars=2) and 'pads' (that on the slider). On
   each handling he drives every driving in lib.js candidates() and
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
const KNOWN = args.includes('--known');
const CONFIGS = arg('--configs', KNOWN ? 'fastback full' : C.CONFIGS.filter(c => c.car !== 'starter').map(c => c.label).join(',')).split(',').map(l => C.configByLabel(l.trim())).filter(Boolean);
const TRACKS = arg('--tracks', KNOWN ? '0,8,20' : CAREER.map((_, i) => i).join(',')).split(',').map(Number);
const HANDLINGS = arg('--handlings', KNOWN ? 'old,new' : 'old,new,pads').split(',');
const EXTRA = JSON.parse(arg('--extra', KNOWN ? '{"fastback":{"VEHICLE":{"HOLD_CRUISE":12}}}' : '{}'));
const OUT = arg('--out', KNOWN ? 'known' : null);
export const SOLO = { POINTS: 0.05, TIME: 0.02 };

function best(index, tune) {
  const rows = C.candidates(index).map(c => ({ name: c.name, ...C.solo(index, tune, c.drive) }));
  const ok = rows.filter(C.clean);
  const most = ok.length ? ok.reduce((a, b) => (b.total > a.total ? b : a)) : null, fastest = ok.length ? ok.reduce((a, b) => (b.seconds < a.seconds ? b : a)) : null;
  return { most: most && { name: most.name, total: most.total, seconds: most.seconds, wallHits: most.wallHits }, fastest: fastest && { name: fastest.name, total: fastest.total, seconds: fastest.seconds, wallHits: fastest.wallHits }, clean: ok.length, tried: rows.length };
}

const out = { extra: EXTRA, handlings: HANDLINGS, bars: SOLO, results: {} };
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
