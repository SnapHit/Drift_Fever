/* UPRIGHT AS A WAY TO PLAY, IN THE PAGE (23 December 2026). As it ships,
   by real touches (the DevTools protocol's), at four upright sizes:
   1. the slider is wider than it was (min(44vw, 300px)), the knob goes
      all the way both ways under a finger, and a finger 24 px past
      either end still steers;
   2. a second finger on BRAKE brakes while the first steers, and on GO
      drives; every control at least 44 px and none touching another;
      GO is big and within a thumb's rest (31 December 2026, the author:
      "too small and ... placed too far down"): at least 12% of the
      height, its middle within 26 px of the slider's; a finger on the gap
      between the two presses one of them, one under GO, down to the edge
      of the screen, presses GO, and one well over BRAKE presses nothing.
      Known answer: the pedals he played, GO 46 px tall 14 px off the
      bottom, fail;
   3. on a track the camera leans into the corner ahead, in a spin and
      in the park it does not; and the car's lowest point is always above
      BRAKE;
   4. turned on its side the slider, BRAKE and GO stand in a row as they
      did, and nothing leans.
   --tracks instead drives a lap of all 24 career tracks at 412x785 and
   counts the frames with the car not whole on the screen, or down at BRAKE
   (to the line: after it the camera looks from the side).
   node game/test/upright/page.js */
import * as R from '../feel/lib.js';
let fails = 0; const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', env = await R.start();
const box = p => p.evaluate(() => { const o = {}; for (const [k, q] of [['s', '#pads .slider'], ['k', '#pads .knob'], ['b', '#pads .brake'], ['g', '#pads .go']]) { const r = document.querySelector(q).getBoundingClientRect(); o[k] = [r.left, r.top, r.width, r.height].map(v => Math.round(v)); } return o; });
const LOW = `window.__low = () => { const F = window.__feel, cam = F.scene.camera, p = F.pose; cam.updateMatrixWorld(); const P = cam.projectionMatrix.elements, V = cam.matrixWorldInverse.elements, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), lx = -Math.cos(p.yaw), lz = Math.sin(p.yaw); let low = 0; for (const f of [-2.3, 2.3]) for (const l of [-0.95, 0.95]) for (const h of [0, 1.35]) { const x = p.x + fx * f + lx * l, y = (p.y || 0) + h, z = p.z + fz * f + lz * l, b = V[1] * x + V[5] * y + V[9] * z + V[13], c = V[2] * x + V[6] * y + V[10] * z + V[14]; low = Math.max(low, (0.5 + P[5] * b / c * 0.5) * innerHeight); } return low; };`;   // the lowest corner of the car's box, px down the screen
const lean = LOW + `(t => { const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000; const s = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } }; const o = { park: 0, track: 0, spin: 0, off: 0, low: 0 }; const T = F.input.touch;
  T.slide(0.6); for (let i = 0; i < 200; i++) { s(1); o.park = Math.max(o.park, Math.abs(F.chase.state.lead)); } T.slide(null);
  L.startRun(L.careerSpec(8)); for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) s(1);
  F.setDriver({ player: 'grip' }); for (let i = 0; i < 900; i++) { s(1); o.track = Math.max(o.track, Math.abs(F.chase.state.lead)); if (!F.onScreen()) o.off++; o.low = Math.max(o.low, window.__low()); } F.setDriver(null);
  const c = F.world.car; c.yaw += Math.PI; c.wvx = -Math.sin(c.yaw) * 15; c.wvz = -Math.cos(c.yaw) * 15; F.chase.reset({ yaw: c.yaw }); for (let i = 0; i < 12; i++) { s(1); o.spin = Math.max(o.spin, Math.abs(F.chase.state.lead)); }
  return o; })()`;
if (process.argv.includes('--tracks')) {
  try {
    const pg = await R.openPage(env, { width: 412, height: 785 }, Q, { touch: true }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    await p.evaluate(LOW); for (let t = 0; t < 24; t++) {
      const r = await p.evaluate(t => { const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000; const s = () => { window.__clock += 1000 / 60; F.frame(window.__clock); }; L.startRun(L.careerSpec(t)); for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) s(); F.setDriver({ player: 'slide' }); const o = { n: 0, off: 0, lead: 0, low: 0, top: document.querySelector('#pads .brake').getBoundingClientRect().top, name: L.app.track.name || '' }, len = L.app.ground.length; let far = 0, was = F.world.along; while (L.app.state === 'drive' && !(L.app.settle > 0) && far < len && o.n < 5400) { s(); let d = F.world.along - was; if (d < -len / 2) d += len; far += d; was = F.world.along; o.n++; if (!F.onScreen()) o.off++; o.low = Math.max(o.low, window.__low()); o.lead = Math.max(o.lead, Math.abs(F.chase.state.lead)); } F.setDriver(null); L.action('title'); return o; }, t);
      say(r.off === 0 && r.lead > 0.1 && r.low < r.top, 'track ' + (t + 1) + ': ' + r.n + ' frames, the car off the screen in ' + r.off + ', its lowest ' + Math.round(r.low) + ' px down (BRAKE from ' + Math.round(r.top) + '), the road up to ' + r.lead.toFixed(2) + ' rad off');
    }
    say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' '));
  } finally { await env.close(); }
  process.exit(fails ? 1 : 0);
}
try {
  for (const [w, h] of [[412, 785], [393, 659], [375, 547], [320, 568]]) {
    const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: true }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    const b = await box(p), was = Math.min(0.44 * w, 300), cdp = await p.context().newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    const y = b.s[1] + b.s[3] / 2, x0 = b.s[0], x1 = b.s[0] + b.s[2], mid = (x0 + x1) / 2, read = () => p.evaluate(() => { const r = window.__feel.input.touch.read(); return [r.steer, r.handbrake, r.go, r.auto]; });
    await T('touchStart', [[mid, y]]); const c = await read(); await T('touchMove', [[x0 - 24 < 1 ? 1 : x0 - 24, y]]); const l = await read(); await T('touchMove', [[x1 + 24, y]]); const r = await read();
    const mx = Math.abs(r[0]), kw = b.k[2], travel = (b.s[2] - kw) / 2, travelWas = (was - (Math.min(0.22 * w, 96) - 14)) / 2;
    say(b.s[2] > was + 20 && travel > travelWas * 1.1 && Math.abs(c[0]) < 0.01 && l[0] === -r[0] && mx > 0.99, '1. ' + w + 'x' + h + ': the slider ' + b.s[2] + ' px wide (was ' + Math.round(was) + '), the knob\'s travel ' + Math.round(travel) + ' px each way (was ' + Math.round(travelWas) + '); centre ' + c[0] + ', ends ' + l[0] + ' and ' + r[0]);
    const at = q => [q[0] + q[2] / 2, q[1] + q[3] / 2]; await T('touchStart', [[x0 + 10, y], at(b.b)]); const br = await read(); await T('touchMove', [[x0 + 10, y], at(b.g)]); const go = await read(); await T('touchEnd', []); const none = await read();
    const gap = (m, n) => Math.max(m[0] - n[0] - n[2], n[0] - m[0] - m[2], m[1] - n[1] - n[3], n[1] - m[1] - m[3]), gaps = [gap(b.s, b.b), gap(b.s, b.g), gap(b.b, b.g)];
    say(br[1] === 1 && br[0] < -0.9 && go[1] === 0 && go[2] === 1 && none[1] === 0 && none[0] === 0 && Math.min(...gaps) >= 8 && [b.b, b.g, b.s].every(q => q[2] >= 44 && q[3] >= 44), '2.   steering with BRAKE ' + JSON.stringify(br) + ', sliding to GO ' + JSON.stringify(go) + ', let go ' + JSON.stringify(none) + '; gaps ' + gaps.join(', ') + ' px; BRAKE ' + b.b[2] + ' by ' + b.b[3] + ', GO ' + b.g[2] + ' by ' + b.g[3]);
    const mid2 = q => h - q[1] - q[3] / 2, big = q => q.g[3] >= 0.12 * h && Math.abs(mid2(q.g) - mid2(q.s)) <= 26 && q.b[3] >= q.g[3], press = async (x, yy) => { await T('touchStart', [[x, yy]]); const v = await read(); await T('touchEnd', []); return v[1] ? 'BRAKE' : v[2] ? 'GO' : 'nothing'; };
    const gx = b.g[0] + b.g[2] / 2, line = await press(gx, (b.b[1] + b.b[3] + b.g[1]) / 2), foot = await press(gx, h - 6), old = await press(gx, h - 37), over = await press(gx, b.b[1] - 40);
    say(big(b) && line !== 'nothing' && foot === 'GO' && old === 'GO' && over === 'nothing', '     GO ' + b.g[3] + ' px tall (' + Math.round(b.g[3] / h * 100) + '% of the height), its middle ' + Math.round(mid2(b.g)) + ' px up, the slider\'s ' + Math.round(mid2(b.s)) + '; a thumb on the line presses ' + line + ', at the bottom edge ' + foot + ', where GO was ' + old + ', well over BRAKE ' + over);
    if (w === 412) { await p.addStyleTag({ content: 'body { --pedF: 14px !important; --pedG: 46px !important; --pedB: min(31vw, 130px) !important; }' }); const was2 = await box(p); say(!big(was2), 'known answer: the pedals he played, GO ' + was2.g[3] + ' px tall, its middle ' + Math.round(mid2(was2.g)) + ' px up: ' + (!big(was2) ? 'CAUGHT' : 'MISSED')); await p.evaluate(() => document.head.lastElementChild.remove()); }
    if (w === 412 || w === 375) { const d = await p.evaluate(lean); say(d.track > 0.15 && d.park === 0 && d.spin < 0.05 && d.off === 0 && d.low < b.b[1], '3.   leans on a track (the road up to ' + d.track.toFixed(2) + ' rad off), not in the park (' + d.park + '), not facing back (' + d.spin.toFixed(3) + '); the car off the screen in ' + d.off + ' of 900 frames, its lowest ' + Math.round(d.low) + ' px down, BRAKE from ' + b.b[1]); }
    say(!pg.errors.length, '     no page errors ' + pg.errors.slice(0, 2).join(' ')); await pg.close();
  }
  const pg = await R.openPage(env, { width: 844, height: 390 }, Q, { touch: true }); await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const b = await box(pg.page), d = await pg.page.evaluate(lean); console.log('on its side', JSON.stringify(b), JSON.stringify(d));
  say(b.g[0] > b.b[0] && b.b[0] > b.s[0] + b.s[2] && b.s[0] === 20 && b.s[2] === 300 && d.track === 0, '4. on its side: slider, BRAKE, GO in a row as before, and no lean (' + d.track + ')'); await pg.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
