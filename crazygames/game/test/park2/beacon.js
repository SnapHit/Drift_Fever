/* THE WAY OUT, LIT (6 December 2026, by the author's word: "the start
   career arch should have pulsing lights making it clearer that that's
   what the player needs to do to exit the stunt park. The lights should
   be pulsing on the floor and pulse towards the arch with arrows. There
   should also be a message on the ground"). A stranger's address as it
   ships, landed in the park. Read from the scene (env/park.js
   beaconState): the arrows, where they lie and which way they point,
   and their light over two seconds of frames; the plates on the floor.

   Bars: at least eight arrows; every one on the way from the start to
   the arch or through it, pointing at the arch (or on out through it
   the way it counts); each arrow's light rises and falls (a pulse, not a
   steady glow); the crests reach the arrows in order towards the arch
   (each arrow's first crest comes after the one before it, further from
   the arch, wrapping once a wave); the two lines are on the floor.
   Known answer: ?park=1 (the park before the arch) has no arrows.

   node game/test/park2/beacon.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const READ = () => {
  const F = window.__feel, sc = F.scene, park = sc.park();
  window.__clock = window.__clock || 1000;
  const frames = [];
  for (let i = 0; i < 120; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); frames.push(park.beaconState().light); }
  const b = park.beaconState(), G = window.__loop.app.track.park;
  return { b, frames, exit: G.exit, start: window.__loop.app.track.start, plates: park.info.plates, arrows: park.info.exitArrows || 0, names: (() => { const n = {}; park.group.traverse(o => { n[o.name] = (n[o.name] || 0) + 1; }); return n; })() };
};

const env = await R.start();
try {
  const pg = await R.openPage(env, { width: 844, height: 390 }, 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2', { touch: true }), page = pg.page;
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const r = await page.evaluate(READ);
  const { b, frames, exit: g, start: s0 } = r;
  say(b.n >= 8 && r.names['park:exitpulse'] === 1, b.n + ' arrows on the floor, in one mesh');
  const len = Math.hypot(g.x - s0.x, g.z - s0.z), ux = (g.x - s0.x) / len, uz = (g.z - s0.z) / len;
  let bad = [];
  b.pts.forEach((p, i) => {
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);   // the way an arrow points (yaw 0 is -z)
    const a = b.at[i];
    if (a > 0) {
      const tx = g.x - p.x, tz = g.z - p.z, tl = Math.hypot(tx, tz), side = Math.abs((p.x - s0.x) * uz - (p.z - s0.z) * ux);
      if (tl === 0 || (fx * tx + fz * tz) / tl < 0.97 || side > 0.5) bad.push(i);
    } else if (Math.abs(fx - g.out) > 0.01 || Math.abs(p.z - g.z) > 0.01) bad.push(i);
  });
  say(!bad.length, 'every arrow on the way and pointing at the arch, or on through it westward (' + (bad.length ? 'off: ' + bad.join(',') : b.pts.length + ' of ' + b.pts.length) + ')');
  const lo = b.at.map((_, i) => Math.min(...frames.map(f => f[i]))), hi = b.at.map((_, i) => Math.max(...frames.map(f => f[i])));
  say(lo.every((v, i) => hi[i] - v > 0.5), 'each arrow pulses: light from ' + Math.min(...lo).toFixed(2) + ' to ' + Math.max(...hi).toFixed(2) + ', least swing ' + Math.min(...hi.map((v, i) => v - lo[i])).toFixed(2));
  /* the first frame each arrow is at its crest; ordered by distance before the arch (far first), the times should rise, wrapping at most once a wave */
  const crest = b.at.map((_, i) => frames.findIndex(f => f[i] > hi[i] - 0.02));
  const order = b.at.map((a, i) => [a, crest[i]]).sort((p, q) => q[0] - p[0]);
  let wraps = 0; for (let k = 1; k < order.length; k++) if (order[k][1] < order[k - 1][1]) wraps++;
  const span = order[0][0] - order[order.length - 1][0], waves = Math.ceil(span / 30) + 1;
  say(wraps <= waves, 'the crests run towards the arch: first crest frames far to near ' + order.map(o => o[1]).join(' ') + ' (' + wraps + ' wraps, at most ' + waves + ' waves over ' + Math.round(span) + ' m)');
  const rev = order.slice().reverse(); let wrapsBack = 0; for (let k = 1; k < rev.length; k++) if (rev[k][1] < rev[k - 1][1]) wrapsBack++;
  say(wrapsBack > wraps, 'and not away from it (the same read near to far wraps ' + wrapsBack + ' times)');
  say(r.plates >= 4, 'the two lines are on the floor before the arch, with the practice lines (' + r.plates + ' plates)');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
  const old = await R.openPage(env, { width: 844, height: 390 }, 'start=park&map=1&pads=2&park=1&first=2&cars=2&clean=2', { touch: true });
  await old.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const o = await old.page.evaluate(() => window.__feel.scene.park().beaconState().n);
  say(o === 0, 'known answer: ?park=1 has no arrows (' + o + '): ' + (o === 0 ? 'CAUGHT' : 'MISSED'));
  await old.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
