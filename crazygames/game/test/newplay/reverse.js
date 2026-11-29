/* THE BRAKE THAT REVERSES (the author, 30 November 2026: "make it so
   that brake also reverses the car if the player gets stuck facing a
   wall"; NEWPLAY.PADS.VEHICLE.BRAKE_REVERSE, physics/world.js). On the
   slider and the pedals, on a phone, in the stunt park in the starter:
   1. driven into the park's south wall on GO, then GO let go and BRAKE
      held: the car gets off the wall by itself, before the stuck
      recovery would put it back (no recovery, no camera cut); and
      stopped square on that wall, nose touching it, BRAKE backs it
      straight off;
   2. at speed in the open, BRAKE alone brakes to a stop and only then,
      BRAKE_REVERSE later, reverses;
   3. GO and BRAKE held together at a standstill never reverse.
   Known answer: the same wall on the three buttons (?pads=1, no
   BRAKE_REVERSE) never reverses: the car sits on the wall until the
   recovery moves it.

   node game/test/newplay/reverse.js   writes review/newplay/reverse.json */
import path from 'node:path';
import * as R from '../feel/lib.js';
import * as N from './lib.js';

const PAGE = q => `const PEDALS = ${q === 'pads=2'}; return (() => {
  const L = window.__loop, F = window.__feel, T = F.input.touch; F.draw = false; window.__clock = 1000;
  L.save.setOnboarded(); T.show();
  const frames = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const press = (k, d) => T.press(k, d);
  const fwd = () => { const c = F.world.car; return c.wvx * -Math.sin(c.yaw) + c.wvz * -Math.cos(c.yaw); };
  const start = () => { press('go', true); frames(2); press('go', false); L.startFree(); frames(2); if (!PEDALS) { press('hb', true); frames(2); press('hb', false); } };   // on the buttons the car drives itself once a control is touched
  const out = { profile: null };
  /* 1. nose into the south wall, then BRAKE */
  start(); out.profile = L.profile().controls;
  const c = F.world.car; c.yaw = Math.PI;   // facing +z: the south wall about 20 m ahead
  press('go', true);
  let touched = -1, zT = null; for (let i = 0; i < 60 * 6; i++) { frames(1); if (F.world.touching && touched < 0) { touched = i; zT = F.world.car.z; } if (touched >= 0 && i > touched + 30) break; }
  press('go', false); frames(10);
  const x0 = F.world.car.x, z0 = F.world.car.z;
  press('hb', true);
  let recovered = 0, minFwd = 0, firstBack = -1;
  for (let i = 0; i < 120; i++) { frames(1); if (F.world.recovered) recovered++; const v = fwd(); minFwd = Math.min(minFwd, v); if (v < -0.5 && firstBack < 0) firstBack = i; }
  press('hb', false); frames(2);
  out.wall = { touched, moved: +Math.hypot(F.world.car.x - x0, F.world.car.z - z0).toFixed(2), recovered, minFwd: +minFwd.toFixed(2), firstBackS: firstBack < 0 ? null : +(firstBack / 60).toFixed(2), touchingAfter: F.world.touching };
  /* stopped square on the wall, nose touching, then BRAKE */
  { const k = F.world.car; k.yaw = Math.PI; k.wvx = 0; k.wvz = 0; k.r = 0; k.z = zT + 0.3; k.x = x0; }   // pressed a little into the wall where it was first met: the walls push it out to touching
  frames(20);
  const zs = F.world.car.z, touchingBefore = F.world.touching || (F.world.lastTouch >= 0 && F.world.time - F.world.lastTouch < 0.4);   // on the wall: touching it, or within the stuck recovery's own 0.4 s of it
  press('hb', true);
  let rec2 = 0, back2 = -1;
  for (let i = 0; i < 120; i++) { frames(1); if (F.world.recovered) rec2++; if (back2 < 0 && fwd() < -0.5) back2 = i; }
  press('hb', false); frames(2);
  out.square = { touchingBefore, backed: +(zs - F.world.car.z).toFixed(2), recovered: rec2, firstBackS: back2 < 0 ? null : +(back2 / 60).toFixed(2), touchingAfter: F.world.touching };
  /* 2. at speed in the open: BRAKE alone stops, then reverses */
  start(); press('go', true); frames(150); press('go', false);
  const v0 = fwd(); press('hb', true);
  let stopAt = -1, backAt = -1;
  for (let i = 0; i < 60 * 6; i++) { frames(1); const v = fwd(); if (stopAt < 0 && v <= 0.3) stopAt = i; if (backAt < 0 && v < -0.5) backAt = i; }
  press('hb', false); frames(2);
  out.open = { v0: +v0.toFixed(2), stopS: stopAt < 0 ? null : +(stopAt / 60).toFixed(2), backS: backAt < 0 ? null : +(backAt / 60).toFixed(2) };
  /* 3. GO and BRAKE together at a standstill */
  start(); frames(30); press('go', true); press('hb', true);
  let minBoth = 0; for (let i = 0; i < 90; i++) { frames(1); minBoth = Math.min(minBoth, fwd()); }
  press('go', false); press('hb', false); frames(2);
  out.both = { minFwd: +minBoth.toFixed(2) };
  L.action('title');
  return out;
})();`;

const env = await R.start(), out = {};
try {
  for (const [name, q] of [['pedals', 'pads=2'], ['buttons', 'pads=1']]) {
    const pg = await R.openPage(env, N.PHONE, q + '&first=2', { touch: true });
    out[name] = await pg.page.evaluate(new Function(PAGE(q)));
    out[name].errors = pg.errors.slice(0, 3);
    await pg.close();
  }
} finally { await env.close(); }

const p = out.pedals, b = out.buttons;
N.say(p.profile === 'pads', 'the pedals drive the park on their own profile (' + p.profile + ')');
N.say(p.wall.touched >= 0 && p.wall.minFwd < -2 && !p.wall.touchingAfter && p.wall.recovered === 0 && p.wall.firstBackS !== null,
  'driven into the south wall, then BRAKE: the car reverses (to ' + p.wall.minFwd + ' m/s) from ' + p.wall.firstBackS + ' s, once it has stopped rolling along the wall the kind wall turned it to, is off the wall at the end, with ' + p.wall.recovered + ' recoveries');
N.say(p.square.touchingBefore && p.square.backed > 2 && !p.square.touchingAfter && p.square.recovered === 0 && p.square.firstBackS !== null && p.square.firstBackS < 0.6,
  'stopped square on the wall, nose touching: BRAKE backs it straight off, ' + p.square.backed + ' m in 2 s, moving back from ' + p.square.firstBackS + ' s, with ' + p.square.recovered + ' recoveries');
N.say(p.open.stopS !== null && p.open.backS !== null && p.open.backS > p.open.stopS + 0.2,
  'at ' + p.open.v0 + ' m/s in the open, BRAKE alone stops the car at ' + p.open.stopS + ' s and only then reverses, at ' + p.open.backS + ' s');
N.say(p.both.minFwd > -0.3, 'GO and BRAKE held together at a standstill never reverse (least forward speed ' + p.both.minFwd + ' m/s)');
N.say(p.errors.length === 0 && b.errors.length === 0, 'no page errors (' + [...p.errors, ...b.errors].join(' | ') + ')');
const caught = b.wall.touched >= 0 && b.square.touchingBefore && b.square.backed < 0.5 && b.wall.minFwd > -0.5;
N.say(caught, 'known answer: on the three buttons (?pads=1) the same wall never reverses the car (driven in: touched at ' + b.wall.touched + ', least forward speed ' + b.wall.minFwd + ' m/s; square on: backed ' + b.square.backed + ' m, recoveries ' + b.square.recovered + '): ' + (caught ? 'CAUGHT' : 'MISSED'));
N.writeJson(path.join(N.dir, 'reverse.json'), out);
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
