/* THE PARKED DONUT (6 December 2026, a play tester's son, through the
   author: "you can kind of cheat by just endlessly donuting"). In the
   park as it ships, on a phone on its side, the probe's thumb holds the
   slider all the way over and BRAKE, so the car settles into the tight
   circle that never ends (about 6 m/s), for 60 s:
   1. after the first 10 s nothing more scores: the total stands still,
      the chain stays empty, the multiplier stays at 1, and no level of
      any challenge is won (LOOP.PARK.MIN_SPEED);
   2. a real slide still scores: the slider most of the way over with
      BRAKE, a wide held slide at speed (about 18 m/s), earns over 300
      points and reaches x4 or more in 10 s.
   Known answer: the floor taken off in the page (scoring.setMinSpeed
   null, TUNE's 6 m/s) and the same parked donut builds the chain and
   wins the long slide, as Ethan found.

   node game/test/park2/donut.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const RUN = old => `(async () => {
  const L = window.__loop, F = window.__feel, I = F.input.touch; F.draw = false; window.__clock = window.__clock || 1000;
  const step = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  if (${old}) F.scoring.setMinSpeed(null);
  const G = L.app.ground.park; if (G.exit) G.exit = null;
  const c = F.world.car; c.x = 120; c.z = 60; c.yaw = 0; c.wvx = 0; c.wvz = 0; c.r = 0;
  I.slide(-1); step(60); I.press('hb', true); step(600);
  const at10 = { total: F.scoring.state.total, chain: F.scoring.state.chain };
  step(3000);
  const parked = { total: F.scoring.state.total, chain: F.scoring.state.chain, mult: F.scoring.state.mult, speed: c.speed, won: JSON.stringify(L.save.state.park.won), at10 };
  I.press('hb', false); I.slide(null); step(120);
  c.x = 120; c.z = 60; c.yaw = 0; c.wvx = 0; c.wvz = 0; c.r = 0; step(5);
  I.slide(0); step(150); const before = F.scoring.state.total; let topMult = 1; I.slide(-0.85); I.press('hb', true); for (let i = 0; i < 600; i++) { step(1); topMult = Math.max(topMult, F.scoring.state.mult); }
  const real = { gained: F.scoring.state.total - before + F.scoring.state.chain * F.scoring.state.mult, mult: topMult, speed: c.speed };
  I.press('hb', false); I.slide(null);
  return { parked, real };
})()`;
const env = await R.start();
try {
  const out = {};
  for (const [name, old] of [['shipped', false], ['known', true]]) {
    const pg = await R.openPage(env, { width: 844, height: 390 }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2', { touch: true });
    await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    out[name] = await pg.page.evaluate(RUN(old)); out[name].errors = pg.errors.slice(0, 2); await pg.close();
  }
  const p = out.shipped.parked, r = out.shipped.real, k = out.known.parked;
  say(p.total === p.at10.total && p.chain === 0 && p.mult === 1 && p.won === '{}', '1. a parked donut at ' + p.speed.toFixed(1) + ' m/s scores nothing after 10 s: total ' + Math.round(p.at10.total) + ' then ' + Math.round(p.total) + ', chain ' + Math.round(p.chain) + ', x' + p.mult + ', levels ' + p.won);
  say(r.gained > 300 && r.mult >= 4, '2. a real held slide at ' + r.speed.toFixed(1) + ' m/s scores: ' + Math.round(r.gained) + ' points in 10 s, up to x' + r.mult);
  say(k.chain > 500 && k.won !== '{}', 'known answer: without the floor the same donut builds a chain of ' + Math.round(k.chain) + ' at x' + k.mult + ' and wins ' + k.won + ': ' + (k.chain > 500 ? 'CAUGHT' : 'MISSED'));
  say(!out.shipped.errors.length && !out.known.errors.length, 'no page errors ' + out.shipped.errors.concat(out.known.errors).join(' | '));
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
