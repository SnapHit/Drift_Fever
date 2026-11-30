/* PARK 2 MEASURE 3, THE LOAN'S SPEED (briefs/PARK-2.md priority 2). In
   the page, as a first visit lands in the park (?start=park, the loan),
   the handling the game gave the lent car is taken from its world and
   driven flat out in a straight line on open ground by the game's own
   physics: the time from a standstill to 60 and 100 km/h, the speed
   after 100, 200 and 400 m (where it shows in the park: its runway is
   167 m, its longest diagonal about 330) and the top speed. The same
   for main's loan (no switch) and the starter. Then the cars that must
   not change, with the switch and without: a drift build bought in the
   garage with every upgrade, and the starter, their handling read
   number by number.

   Known answer: the loan with its speed layer (NEWPLAY.LOAN.FAST) taken
   out in the page reads as no faster than main's.

   node game/test/park2/speed.js   writes review/park2/speed.json */
import * as R from '../feel/lib.js';
import * as P from './lib.js';

const env = await R.start(), out = {};
const MEASURE = `async () => {
  const W = await import('/src/physics/world.js'), Lay = await import('/src/park/layout.js');
  const tune = window.__feel.world.tune;
  const g = Lay.stuntPark(false); g.walls = []; g.cones = []; g.bounds = { minX: -9000, maxX: 9000, minZ: -9000, maxZ: 9000 }; g.start = { x: 0, z: 0, yaw: 0 };
  const w = W.createWorld(g, { tune });
  let t60 = null, t100 = null, d = 0; const at = {};
  for (let i = 0; i < 60 * 120; i++) { w.stepWorld({ steer: 0, throttle: 1, brake: 0, handbrake: 0 }); const v = w.car.speed, t = (i + 1) / 120; d += v / 120; if (t60 === null && v >= 60 / 3.6) t60 = t; if (t100 === null && v >= 100 / 3.6) t100 = t; for (const D of [100, 200, 400]) if (at[D] === undefined && d >= D) at[D] = +(v * 3.6).toFixed(1); }
  return { t60: +t60.toFixed(3), t100: +t100.toFixed(3), top: +(w.car.speed * 3.6).toFixed(1), at, car: window.__loop.carShown().id };
}`;
const HANDLING = `() => { const t = window.__feel.world.tune; if (!t) return null; const o = {}; for (const s of ['VEHICLE', 'ASSIST']) for (const k in t[s]) o[s + '.' + k] = t[s][k]; return o; }`;
async function loanOn(query, tweak) {
  const pg = await R.openPage(env, R.PORTRAIT, 'first=2&pads=2&start=park' + (query ? '&' + query : ''), { touch: true });
  if (tweak) await pg.page.evaluate(new Function('return (async () => { ' + tweak + ' })()'));
  const r = await pg.page.evaluate(new Function('return (' + MEASURE + ')()'));
  r.loan = await pg.page.evaluate(() => !!window.__loop.loan());
  r.errors = pg.errors.slice(0, 3);
  await pg.close();
  return r;
}
/* a car of the save's in the park: bought with every upgrade, driven on the slider */
async function owned(query, car) {
  const pg = await R.openPage(env, R.PORTRAIT, 'first=2&pads=2&start=title' + (query ? '&' + query : ''), { touch: true });
  const h = await pg.page.evaluate(([car, HANDLING]) => {
    const L = window.__loop, S = L.save; S.state.coins = 999999;
    if (!S.state.cars[car]) S.buyCar(car, 0);
    for (const k of ['power', 'grip', 'steer']) for (let i = 0; i < 3; i++) S.buyUpgrade(car, k);
    S.chooseCar(car); S.write();
    L.action('park'); L.action('free');
    return new Function('return (' + HANDLING + ')()')();
  }, [car, HANDLING]);
  await pg.close();
  return h;
}
const T = (await import('../../src/tune.js')).NEWPLAY.LOAN.FAST;
out.main = await loanOn('');
out.two = await loanOn('park=2');
out.known = await loanOn('park=2', `const T = await import('/src/tune.js'), L = window.__loop; delete T.NEWPLAY.LOAN.FAST; L.action('title'); L.startFree({ loan: true });`);
out.starter = await (async () => { const pg = await R.openPage(env, R.PORTRAIT, 'first=2&pads=2&start=title&park=2', { touch: true }); await pg.page.evaluate(() => { const L = window.__loop; L.action('park'); L.action('free'); }); const r = await pg.page.evaluate(new Function('return (' + MEASURE + ')()')); await pg.close(); return r; })();
const ratio = (a, b) => +(a / b).toFixed(3);
out.gain = { accel: ratio(out.main.t100, out.two.t100), top: ratio(out.two.top, out.main.top), at100: ratio(out.two.at[100], out.main.at[100]), at200: ratio(out.two.at[200], out.main.at[200]), at400: ratio(out.two.at[400], out.main.at[400]) };
console.log('                0-60 s   0-100 s   top km/h   at 100 m   at 200 m   at 400 m');
for (const k of ['main', 'two', 'known', 'starter']) { const r = out[k]; console.log('  ' + k.padEnd(12) + String(r.t60).padEnd(9) + String(r.t100).padEnd(10) + String(r.top).padEnd(11) + String(r.at[100]).padEnd(11) + String(r.at[200]).padEnd(11) + r.at[400] + '   (' + r.car + (r.loan ? ', the loan' : '') + ')'); }
P.say(out.main.loan && out.two.loan && out.main.car === 'driftbuild' && out.two.car === 'driftbuild', 'both are the loan as a first visit lands in it');
P.say(Math.abs(out.gain.accel - 1.3) <= 0.05, '0 to 100 km/h: ' + out.main.t100 + ' s on main\'s loan, ' + out.two.t100 + ' s with the switch: x' + out.gain.accel + ' as quick (about 1.3 asked)');
P.say(Math.abs(out.gain.top - 1.3) <= 0.05, 'top speed: ' + out.main.top + ' km/h on main\'s loan, ' + out.two.top + ' with the switch: x' + out.gain.top + ' (about 1.3 asked)');
console.log('  where it shows in the park: x' + out.gain.at100 + ' after 100 m, x' + out.gain.at200 + ' after 200 m, x' + out.gain.at400 + ' after 400 m');
P.say(out.known.t100 === out.main.t100 && out.known.top === out.main.top, 'known answer: the loan with FAST taken out reads as no faster than main\'s: ' + out.known.t100 + ' s and ' + out.known.top + ' km/h against ' + out.main.t100 + ' and ' + out.main.top + ': ' + (out.known.t100 === out.main.t100 ? 'CAUGHT' : 'MISSED'));
/* the cars that must not change */
for (const car of ['driftbuild', 'starter', 'hatch']) {
  const a = await owned('', car), b = await owned('park=2', car);
  const diff = Object.keys(Object.assign({}, a, b)).filter(k => a[k] !== b[k]);
  out['owned-' + car] = { same: !diff.length, diff };
  P.say(!diff.length, car + ' bought with every upgrade, in the park: its handling with the switch is the same as without, number for number (' + Object.keys(a || {}).length + ' numbers' + (diff.length ? '; differ: ' + diff.join(', ') : '') + ')');
}
P.say(T && T.SCALE && !T.VEHICLE && !T.ASSIST, 'the speed layer only scales: ' + JSON.stringify(T));
await env.close();
P.writeJson('speed.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
