/* THE KEYBOARD AS THE PEDALS (6 December 2026, evening, by the author's
   word after a desktop play: "the car still goes by itself ... we need to
   make the desktop experience consistent with the mobile experience";
   src/newplay.js KEYS_PEDALS). A stranger's address as it ships, on a
   desktop (1280x720, no touch), by real key presses:
   1. it lands in the park, the run on the pedals' profile, the prompt
      says to hold W to drive and the title's hint says W drives;
   2. no key held, the car does not move;
   3. W held, it gathers speed; W let go, it rolls and slows, never
      gathering speed;
   4. SPACE alone with W held slows it hard;
   5. SPACE with D held slides, with W let go, as BRAKE does on the phone;
   6. at a standstill, S held reverses (BRAKE_REVERSE), as BRAKE does.
   Known answer: ?keys=1, the keyboard before it: a steer key alone and
   no W, and the car drives off by itself.

   node game/test/newplay/keys.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2';
const LIB = `
  window.__s = n => { const F = window.__feel; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } return window.__fwd(); };
  window.__fwd = () => { const c = window.__feel.world.car; return +(c.wvx * -Math.sin(c.yaw) + c.wvz * -Math.cos(c.yaw)).toFixed(2); };
  window.__put = () => { const c = window.__feel.world.car; c.x = 0; c.z = 60; c.yaw = 0; c.wvx = 0; c.wvz = 0; c.r = 0; };
  window.__clock = window.__clock || 1000; window.__feel.draw = false;
  if (window.__loop.app.ground && window.__loop.app.ground.park) window.__loop.app.ground.park.exit = null;
`;
const env = await R.start();
try {
  const pg = await R.openPage(env, { width: 1280, height: 720 }, Q), page = pg.page, K = page.keyboard;
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  await page.evaluate(LIB);
  const ev = js => page.evaluate(js);
  const out = {};
  out.profile = await ev(`window.__loop.app.profile.controls`);
  await ev('__put(); __s(10)');
  await K.down('KeyD'); await ev('__s(30)'); await K.up('KeyD');   // a steer press, as a player looking about would make
  out.still = await ev('__s(120)');
  out.prompt = await ev(`(document.querySelector('#onboard .prompt') || {}).innerText || ''`);
  await K.down('KeyW'); out.go = await ev('__s(150)'); await K.up('KeyW');
  out.roll = await ev('__s(60)');
  await ev('__put(); __s(5)'); await K.down('KeyW'); await ev('__s(150)'); out.before = await ev('__fwd()');
  await K.down('Space'); out.braked = await ev('__s(60)'); await K.up('Space'); await K.up('KeyW');
  await ev('__put(); __s(5)'); await K.down('KeyW'); await ev('__s(150)'); await K.up('KeyW');
  await K.down('KeyD'); await K.down('Space');
  out.slid = await ev(`(() => { let d = 0; for (let i = 0; i < 90; i++) { __s(1); if (window.__feel.world.car.drifting) d++; } return d; })()`);
  await K.up('Space'); await K.up('KeyD');
  await ev('__put(); __s(30)'); await K.down('KeyS'); out.reverse = await ev('__s(120)'); await K.up('KeyS');
  await ev(`window.__loop.action('title')`); await page.waitForTimeout(300);
  out.hint = await ev(`(document.querySelector('.screen .hint') || {}).innerText || ''`);
  say(out.profile === 'pads', '1. a keyboard run is on the pedals\' profile (' + out.profile + ')');
  say(/Hold W to drive/.test(out.prompt), '   the prompt: "' + out.prompt.replace(/\s+/g, ' ') + '"');
  say(/W or Up drives/.test(out.hint), '   the title: "' + out.hint + '"');
  say(Math.abs(out.still) < 0.5, '2. no W, the car stays put after a steer press: ' + out.still + ' m/s');
  say(out.go > 20, '3. W held 2.5 s: ' + out.go + ' m/s');
  say(out.roll < out.go, '   W let go 1 s: rolls on at ' + out.roll + ' m/s, slower');
  say(out.braked < out.before - 8, '4. SPACE with W held slows it: ' + out.before + ' to ' + out.braked + ' m/s in 1 s');
  say(out.slid > 30, '5. SPACE with D: drifting ' + out.slid + ' of 90 frames');
  say(out.reverse < -0.5, '6. S held at a standstill reverses: ' + out.reverse + ' m/s');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
  const old = await R.openPage(env, { width: 1280, height: 720 }, Q.replace('keys=2', 'keys=1'));
  await old.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  await old.page.evaluate(LIB); await old.page.evaluate('__put(); __s(10)');
  await old.page.keyboard.down('KeyD'); await old.page.evaluate('__s(30)'); await old.page.keyboard.up('KeyD');
  const drove = await old.page.evaluate('__s(120)');
  say(drove > 5, 'known answer: ?keys=1 drives off by itself after a steer press: ' + drove + ' m/s: ' + (drove > 5 ? 'CAUGHT' : 'MISSED'));
  await old.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
