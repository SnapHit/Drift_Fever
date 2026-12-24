/* THE CAMERA BEHIND THE MENUS (25 December 2026). It went all the way
   round the car on the grid, and the start's gantry stands 6 m ahead of
   that car at the camera's own height: for three eighths of every round
   the picture behind a menu was a post, the banner's edge, or its name
   back to front. On most circuits a catch fence stands beside the grid
   too. It swings behind the car now (camera/chase.js orbit).

   1  in Node, on all 24 career tracks, upright and on its side, a whole
      swing: never within 4 m of the gantry, always inside the road (so
      never through a fence), and no jump. Known answer: all the way
      round, as it was, it goes past the gantry on every track.
   2  in the page, on the race's menu, at four sizes and on every track two
      people race on: the car stands where the card does not cover it, all
      the way through the swing; and the lens is given back when a race
      begins and on the career's list. Known answer: with the lens left
      alone the car is behind the card on a phone held upright.

   node game/test/camera/menu.js [--node]     (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { trackFor } from '../../src/ground/source.js';
import { careerSpec, CAREER } from '../../src/loop/modes.js';
import { createChaseCamera } from '../../src/camera/chase.js';
import { SET } from '../../src/versus/set.js';
import * as R from '../feel/lib.js';

let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + s); };
const PERIOD = 2 * Math.PI * (95 * Math.PI / 180) / 0.25;

/* where the camera is through t: ahead of the car along the way it points, and out to its right, m */
function swing(track, aspect, grid) {
  const chase = createChaseCamera(), s = track.start, yaw = s.yaw === undefined ? s.heading : s.yaw, out = [], at = { x: 0, z: 0 };
  const cam = { position: { set(x, y, z) { at.x = x; at.z = z; } }, lookAt() {}, updateProjectionMatrix() {}, fov: 0 };
  for (let t = 0; t < PERIOD; t += 0.1) { chase.orbit({ x: s.x, y: 0, z: s.z, yaw }, t, cam, aspect, grid ? { yaw, half: track.centre[1].width / 2 } : null); const dx = at.x - s.x, dz = at.z - s.z; out.push({ ahead: -(dx * Math.sin(yaw) + dz * Math.cos(yaw)), right: dx * Math.cos(yaw) - dz * Math.sin(yaw) }); }
  return out;
}
let worst = { gate: Infinity, edge: Infinity, step: 0 }, past = 0;
for (let i = 0; i < CAREER.length; i++) for (const aspect of [0.52, 2.16]) {
  const t = trackFor(careerSpec(i)), c = t.centre, half = c[1].width / 2;
  let k = 0, d = Infinity; c.forEach((p, j) => { const e = Math.hypot(p.x - t.start.x, p.z - t.start.z); if (e < d) { d = e; k = j; } });
  const gate = (t.startLine === undefined ? 8 : t.startLine) - k * t.length / c.length, S = swing(t, aspect, true), old = swing(t, aspect, false);
  worst.gate = Math.min(worst.gate, ...S.map(p => gate - p.ahead)); worst.edge = Math.min(worst.edge, ...S.map(p => half - Math.abs(p.right)));
  worst.step = Math.max(worst.step, ...S.slice(1).map((p, j) => Math.hypot(p.ahead - S[j].ahead, p.right - S[j].right)));
  if (old.some(p => p.ahead > gate)) past++;
}
say(worst.gate >= 4 && worst.edge >= 0.4 && worst.step < 0.4, '1 on 24 tracks, both ways up: at its nearest ' + worst.gate.toFixed(1) + ' m short of the gantry and ' + worst.edge.toFixed(1) + ' m inside the road, ' + (worst.step * 10).toFixed(1) + ' m/s at the most');
say(past === 48, '1 known answer: all the way round it goes past the gantry in ' + past + ' of 48');

if (!process.argv.includes('--node')) {
  const env = await R.start(), Q = 'start=title&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&turn=2&live=on';
  try {
    for (const [w, h] of [[412, 785], [375, 547], [844, 390], [1280, 720]]) {
      const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: w < 1000, init: 'window.__vsTest = true;' }), p = pg.page;
      const r = await p.evaluate(async ([set, period]) => {
        const L = window.__loop, F = window.__feel, V = L.versus.V, THREE = F.scene.THREE, cam = F.scene.camera; F.draw = false; let clock = performance.now();
        const go = n => { for (let i = 0; i < n; i++) F.frame(clock += 17); };
        V.asked = true; V.open = true; L.save.setOnboarded(); L.save.state.career['0'] = { best: 1620, stars: 2 };
        const where = () => { cam.updateMatrixWorld(); const e = cam.matrixWorldInverse.elements, q = cam.projectionMatrix.elements, c = F.pose, y = (c.y || 0) + 0.6, x = [c.x, y, c.z, 1], m = (a, v) => [0, 1, 2, 3].map(i => a[i] * v[0] + a[4 + i] * v[1] + a[8 + i] * v[2] + a[12 + i] * v[3]), s = m(q, m(e, x)); return { x: (s[0] / s[3] * 0.5 + 0.5) * innerWidth, y: (0.5 - s[1] / s[3] * 0.5) * innerHeight }; };
        const out = [];
        for (let k = 0; k < set.length; k++) {
          L.startRun(L.careerSpec(set[k])); go(2); L.app.state = 'versus'; V.pick = k; V.screen = 'menu'; V.race = null; L.screens.versus(L.versus.card()); go(40);
          const r = document.querySelector('.versus .side').getBoundingClientRect();
          for (let i = 0; i < 12; i++) { L.app.menuT = period * i / 12; go(2); const s = where(), under = s.x > r.left && s.x < r.right && s.y > r.top && s.y < r.bottom, old = innerWidth / 2 < r.right && innerHeight / 2 > r.top; out.push({ under, off: s.x < 0 || s.y < 0 || s.x > innerWidth || s.y > innerHeight, old, s: [Math.round(s.x), Math.round(s.y)] }); }
        }
        const lens = () => !!(cam.view && cam.view.enabled), on = lens();
        L.startRun(L.careerSpec(0)); go(3); const race = lens(); L.app.state = 'versus'; L.screens.versus(L.versus.card()); go(3); const again = lens(); L.action('career'); go(3); return { out, on, race, again, career: lens() };
      }, [SET.map(T => T.index), PERIOD]);
      say(r.out.every(o => !o.under && !o.off), '2 ' + w + 'x' + h + ': the car clear of the card in ' + r.out.filter(o => !o.under && !o.off).length + ' of ' + r.out.length + ' looks, as at ' + r.out[0].s);
      say(r.on && !r.race && r.again && !r.career, '2 ' + w + 'x' + h + ': the lens is given back when a race begins, and on the career\'s list');
      if (w === 412) say(r.out.every(o => o.old), '2 known answer: with the lens left alone the car is behind the card');
      if (pg.errors && pg.errors.filter(e => !/WebSocket|404/.test(e)).length) say(false, w + 'x' + h + ' ' + pg.errors.filter(e => !/WebSocket|404/.test(e))[0]);
      await pg.context.close();
    }
  } finally { await env.browser.close(); }
}
console.log(bad ? bad + ' failed' : 'PASS camera/menu');
process.exit(bad ? 1 : 0);
