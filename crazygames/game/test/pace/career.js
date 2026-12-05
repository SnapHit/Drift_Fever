/* THE CAREER'S PACE (5 December 2026, evening: FIRST.PACE in tune.js, by
   the author's word: the career's starter cars were "too slow and crap"
   after the park's loan). In the page, where round 2's handling is on, as
   it ships: every car the player can own, plain and with every upgrade,
   built by handlingFor as a career run builds it on the slider, run flat
   out from a standstill on open ground: 0 to 100 km/h and the top speed.
   Bars: the starter 0 to 100 in 2.4 s or less and 230 km/h or more (it
   was 2.75 s and 184); the drift build with every upgrade within 1 per
   cent of the park's loan; the ladder in its order (every paid car at
   least as quick off the line as the plain starter, as before); the loan
   as it was (1.50 s, 282 km/h). Known answer: ?first=1&cars=1, the cars
   before round 2, read the old pace.

   node game/test/pace/career.js   writes review/pace/career.json */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';

const OUT = path.join(R.root, 'review', 'pace', 'career.json');
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); };
const MEASURE = async () => {
  const P = await import('/src/physics/profile.js'), V = await import('/src/physics/vehicle.js'), T = await import('/src/tune.js'), L = await import('/src/park/loan.js');
  const FULL = { power: 3, grip: 3, steer: 3 }, prof = { controls: 'pads' }, out = {};
  const run = t => { const s = V.createVehicle(0, 0, 0, t); let t100 = null; for (let i = 0; i < 120 * 30; i++) { V.stepVehicle(s, { steer: 0, throttle: 1, brake: 0, handbrake: 0 }, V.STEP); if (t100 === null && s.speed * 3.6 >= 100) t100 = (i + 1) * V.STEP; } return { t100: +t100.toFixed(2), top: +(s.speed * 3.6).toFixed(0) }; };
  for (const id of ['starter', 'hatch', 'tourer', 'fastback', 'driftbuild']) { out[id] = run(P.handlingFor(id, null, prof)); out[id + ' full'] = run(P.handlingFor(id, FULL, prof)); }
  out.loan = run(L.loanTune(P.handlingFor('driftbuild', FULL, prof, true), T.NEWPLAY.LOAN, true));
  return out;
};
const env = await R.start(), res = {};
try {
  for (const [k, q] of [['shipped', 'first=2&cars=2&clean=2&start=title'], ['before', 'first=1&cars=1&start=title']]) {
    const pg = await R.openPage(env, { width: 844, height: 390 }, q, { touch: true });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app, null, { timeout: 180000 });
    res[k] = await pg.page.evaluate(MEASURE); res[k].errors = pg.errors.slice(0, 3);
    await pg.close();
  }
} finally { await env.close(); }
for (const [k, r] of Object.entries(res)) { console.log(k); for (const [c, m] of Object.entries(r)) if (c !== 'errors') console.log('  ' + c.padEnd(18) + '0 to 100 ' + m.t100 + ' s, top ' + m.top + ' km/h'); }
const S = res.shipped, B = res.before;
say(S.starter.t100 <= 2.4 && S.starter.top >= 230, 'the starter: 0 to 100 in ' + S.starter.t100 + ' s, ' + S.starter.top + ' km/h (bars 2.4 s, 230; before ' + B.starter.t100 + ' s, ' + B.starter.top + ')');
say(Math.abs(S['driftbuild full'].t100 / S.loan.t100 - 1) <= 0.01 && Math.abs(S['driftbuild full'].top / S.loan.top - 1) <= 0.01, 'the drift build with every upgrade is the loan: ' + S['driftbuild full'].t100 + ' s and ' + S['driftbuild full'].top + ' km/h against ' + S.loan.t100 + ' and ' + S.loan.top);
const order = ['hatch', 'tourer', 'fastback', 'driftbuild'].every(c => S[c].t100 <= S.starter.t100) === ['hatch', 'tourer', 'fastback', 'driftbuild'].every(c => B[c].t100 <= B.starter.t100);
say(order, 'the ladder keeps its order: every paid car at least as quick off the line as the plain starter, as before (' + ['hatch', 'tourer', 'fastback', 'driftbuild'].map(c => c + ' ' + S[c].t100).join(', ') + ')');
say(S.loan.t100 === B.loan.t100 && S.loan.top === B.loan.top, 'the loan as it was: ' + S.loan.t100 + ' s, ' + S.loan.top + ' km/h');
say(!S.errors.length && !B.errors.length, 'no page errors (' + S.errors.concat(B.errors).join(' | ') + ')');
const ka = B.starter.t100 > 2.6 && B.starter.top < 200;
say(ka, 'known answer: ?first=1&cars=1 reads the old pace (starter ' + B.starter.t100 + ' s, ' + B.starter.top + ' km/h): ' + (ka ? 'CAUGHT' : 'MISSED'));
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
