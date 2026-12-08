/* THE DAILY'S TRACKS, TIGHT (9 December 2026; src/tracks/daily.js). In
   Node: every day of a year from 9 December 2026, the daily as it was
   (the plain mix) and as it is (a drift mix, drawn and checked against
   DAILY.BAR). Reports, for each side, the drift corners (worst and
   median), days with a corner wider than 60 m, the longest straight,
   days that pass the bar, how many candidates a day tried, and the
   slowest day to build. Passes when every day passes the bar and the
   slowest day builds in under a second here; known answer: the plain
   mix fails it.
     node game/test/daily/tight.js [days] */
import { generateTrack, dailySeed } from '../../src/tracks/generate.js';
import { dailyTrack, dailyMeasure, dailyPasses, DAILY } from '../../src/tracks/daily.js';

const DAYS = +process.argv[2] || 365;
let failed = 0;
const say = (ok, msg) => { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failed++; };
const sides = { before: [], now: [] };
const mixes = {}, kinds = {};
let slowest = 0, slowDay = '';
for (let i = 0; i < DAYS; i++) {
  const d = new Date(2026, 11, 9 + i), seed = dailySeed(d), kind = seed & 1 ? 'sprint' : 'circuit';
  const t0 = generateTrack(seed, { kind, difficulty: 0.5 });
  sides.before.push({ m: dailyMeasure(t0), pass: dailyPasses(t0) });
  const a = Date.now(), t = dailyTrack(seed, kind), ms = Date.now() - a;
  if (ms > slowest) { slowest = ms; slowDay = d.toDateString(); }
  sides.now.push({ m: t.daily.measure, pass: t.daily.passed, tries: t.daily.tries });
  mixes[t.daily.mix] = (mixes[t.daily.mix] || 0) + 1; kinds[t.kind] = (kinds[t.kind] || 0) + 1;
}
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const sum = rows => ({
  pass: rows.filter(r => r.pass).length,
  driftMin: Math.min(...rows.map(r => r.m.drift)), driftMed: med(rows.map(r => r.m.drift)),
  zeroDrift: rows.filter(r => r.m.drift === 0).length,
  wideDays: rows.filter(r => r.m.widest > DAILY.BAR.WIDEST).length, widest: Math.round(Math.max(...rows.map(r => r.m.widest))),
  straight: Math.round(Math.max(...rows.map(r => r.m.straight))),
  length: [Math.round(Math.min(...rows.map(r => r.m.length))), Math.round(Math.max(...rows.map(r => r.m.length)))],
});
const B = sum(sides.before), N = sum(sides.now);
const tries = sides.now.map(r => r.tries);
console.log('before', JSON.stringify(B));
console.log('now   ', JSON.stringify(N), 'tries median ' + med(tries) + ', worst ' + Math.max(...tries), 'mixes ' + JSON.stringify(mixes), 'kinds ' + JSON.stringify(kinds));
say(N.pass === DAYS, `every one of ${DAYS} days passes the bar (${N.pass}): at least ${DAILY.BAR.drift.circuit} drift corners on a circuit and ${DAILY.BAR.drift.sprint} on a sprint (worst ${N.driftMin}, median ${N.driftMed}), none wider than ${DAILY.BAR.WIDEST} m (widest ${N.widest}), no straight over ${DAILY.BAR.STRAIGHT} m (longest ${N.straight})`);
say(slowest < 1000, `the slowest day builds in ${slowest} ms here (${slowDay}), a candidate tried ${Math.max(...tries)} times at most`);
say(Object.keys(mixes).length === DAILY.MIXES.length && Object.keys(kinds).length === 2, 'the days vary: every mix and both kinds come up');
say(B.pass < DAYS * 0.5, `known answer: the plain mix fails the bar on most days (${DAYS - B.pass} of ${DAYS}; ${B.zeroDrift} days with no drift corner, ${B.wideDays} with a corner wider than ${DAILY.BAR.WIDEST} m)`);
console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
