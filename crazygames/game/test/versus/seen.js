/* WHAT IS IN THE PICTURE (briefs/VERSUS.md, 25 December 2026). Until this
   day a person raced was smoke, lights and a name with no car: every
   probe read where the car was and none whether it was drawn. The real
   Worker, a real page and a scripted friend.

   A  on the grid and just after GO the friend's car is there: drawn,
      solid, in its paint, and with the player's own wholly between the
      sides of the screen for the last second of the count and at GO, on
      a phone upright, on its side and on a desktop (known answer: the
      camera of a run alone loses it upright
   B  the picture over the results is taken from the road: some seconds
      after the line the camera is not beyond a wall, on every track of
      the set, crossed at speed. Known answer: a camera that never changes
      sides is
   C  the full screen button does not light up in a race of two

   node game/test/versus/seen.js [--only AB] [--shots <dir>]   (from crazygames/) */
import fs from 'node:fs';
import { startDev, checker, player, sleep, SET } from './lib.js';
import { openBrowser, openPage, host, codeOf, NUMBERS } from './pages.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d, ONLY = arg('--only', 'ABC'), SHOTS = arg('--shots', null);
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const C = checker('seen'), dev = await startDev(8874, { ROOMS_OPEN: 'true' }, { fresh: true }), browser = await openBrowser();
const sizes = [['upright', { width: 390, height: 664 }, false], ['upright, small', { width: 375, height: 548 }, false], ['on its side', { width: 844, height: 390 }, false], ['a desktop', { width: 1280, height: 720 }, true]];
/* the two cars now: drawn, and from which px to which across */
const cars = () => {
  const F = window.__feel, L = window.__loop, R = L.versus.V.run, s = F.scene, W = innerWidth, V = s.THREE.Vector3; if (!R) return null;
  const across = (p, yaw) => { let a = 1e9, b = -1e9; s.camera.updateMatrixWorld(); for (const [f, l] of [[2.1, 0.95], [2.1, -0.95], [-2.1, 0.95], [-2.1, -0.95]]) { const v = new V(p.x - Math.sin(yaw) * f - Math.cos(yaw) * l, (p.y || 0) + 0.5, p.z - Math.cos(yaw) * f + Math.sin(yaw) * l).project(s.camera), x = v.z < 1 ? (v.x + 1) / 2 * W : 1e9; a = Math.min(a, x); b = Math.max(b, x); } return [Math.round(a), Math.round(b)]; };
  const m = s.rivalModel(); let solid = !!m; if (m) m.group.traverse(o => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.opacity < 0.05) solid = solid && !!o.material.userData.op && o.material.userData.op.o < 0.05; });
  const box = q => { const e = document.querySelector(q); if (!e || e.hidden || !e.textContent) return null; const b = e.getBoundingClientRect(); return b.width ? b : null; }, tag = box('#tag'), n = box('#count'), over = !!(tag && n && tag.right > n.left && tag.left < n.right && tag.bottom > n.top && tag.top < n.bottom);
  const c = L.app.world.car, r = s.rivalRoot.position; return { over, tag: !!tag, state: L.app.state, left: L.app.countdown, t: L.versus.clock(performance.now()), shown: !!m && s.rivalRoot.visible, solid, me: across(c, c.yaw), him: across(r, s.rivalRoot.rotation.y), W, paint: m && m.paintHex };
};
/* sampled in the page every frame, so nothing between two looks is missed */
const film = () => { const out = window.__film = []; const f = () => { try { const o = window.__cars(); if (o) out.push(o); } catch (e) { out.push({ error: String(e) }); } if (out.length < 900) requestAnimationFrame(f); }; requestAnimationFrame(f); };
const pages = [], bots = [];
try {
  if (ONLY.includes('A')) for (const known of [false, true]) for (const [what, size, desk] of known ? sizes.slice(0, 1) : sizes) {
    const A = await host(browser, dev.origin, { size, desk }); pages.push(A);
    if (known) await A.ev(async () => { const D = await import('/src/camera/director.js'); D.DIRECTOR.BATTLE = false; });
    await A.ev('window.__cars = ' + cars.toString() + '; (' + film.toString() + ')()');
    const B = player(dev.origin, { code: await codeOf(A), look: [0, 0, 0, 0, 0] }); bots.push(B); await B.wait('hi'); B.r.ready(); await B.wait('go', 30000);
    B.drive(t => 14 * Math.max(0, t / 1000 - 0.4) ** 1.5);
    if (SHOTS && !known) { await A.until(() => window.__loop.app.state === 'countdown' && window.__loop.app.countdown < 2.4, 30000); await A.shot(SHOTS + '/grid-' + size.width + '.png'); }
    await A.until(() => window.__loop.app.state === 'drive', 40000); if (SHOTS && !known) await A.shot(SHOTS + '/go-' + size.width + '.png'); await sleep(1600);
    const f = (await A.ev(() => window.__film)).filter(o => o.state === 'countdown' || o.state === 'drive'), bad = f.slice(2).filter(o => o.error || !o.shown || !o.solid), last = f.filter(o => o.state === 'countdown' && o.left < 1), cut = last.filter(o => o.him[0] < 0 || o.him[1] > o.W || o.me[0] < 0 || o.me[1] > o.W);
    if (known) C.check('A known answer: without the pair\'s own camera one of them is cut, upright, in ' + cut.length + ' frames of ' + last.length, cut.length > 0, last.slice(-1)[0]);
    else { C.check('A ' + what + ': the other car is drawn, and solid, in each of ' + f.length + ' frames from the grid until 1.6 s after GO', f.length > 40 && !bad.length, bad.slice(0, 2)); C.check('A ' + what + ': its name is up in ' + f.filter(o => o.tag).length + ' of them, never over the count', f.some(o => o.tag) && !f.some(o => o.over), f.filter(o => o.over).slice(0, 1)); C.check('A ' + what + ': both cars wholly in the picture for the last second of the count and at GO', last.length > 2 && !cut.length, cut.slice(0, 2).concat(last.slice(-1))); }
    if (!known) { const n = await A.ev(() => ({ me: window.__feel.scene.carPaint(), him: window.__feel.scene.rivalModel().paintHex })); C.check('A ' + what + ': two of the same car are in two paints', n.me !== n.him, n); }
    B.bye(); await A.ctx.close();
  }
  if (ONLY.includes('B')) {
    const where = () => { const F = window.__feel, L = window.__loop, w = L.app.world, T = L.app.track, c = T.centre[w.centreIndex], cam = F.scene.camera.position, lat = (cam.x - c.x) * -Math.cos(c.heading) + (cam.z - c.z) * Math.sin(c.heading); return { cam: +lat.toFixed(2), car: +w.lateral.toFixed(2), half: w.halfWidth, speed: +w.car.speed.toFixed(1) }; };
    const race = async (k, stay) => {
      const P = await openPage(browser, dev.origin, { q: 'live=on' }); pages.push(P); await P.until(() => window.__loop.versus.V.open === true, 30000);
      if (stay) await P.ev(async () => { const D = await import('/src/camera/director.js'); D.DIRECTOR.CROSS_MAX = 0; });
      await P.ev(k => { window.__loop.versus.V.quick = { track: k, run: undefined }; }, (k + SET.length - 1) % SET.length); await P.tap('[data-action="vs"]'); await P.tap('[data-action="vs-quick"]'); await P.until(() => window.__loop.app.state === 'drive', 30000);
      await P.drive('slide', NUMBERS[SET[k].index].slide); await P.until(() => { const L = window.__loop; return L.app.state === 'results' && !L.results().wait; }, 150000); await sleep(3500);
      const o = await P.ev(where); if (SHOTS) await P.shot(SHOTS + '/finish-' + (k + 1) + (stay ? '-stay' : '') + '.png'); await P.ctx.close(); return o;
    };
    const run = async stay => { const out = []; for (let k = 0; k < SET.length; k += 2) out.push(...await Promise.all([k, k + 1].filter(x => x < SET.length).map(x => race(x, stay)))); return out; };
    const a = await run(false), beyond = o => Math.abs(o.cam) > o.half + 0.3; a.forEach((o, k) => C.check('B track ' + (SET[k].index + 1) + ': at rest ' + o.car + ' m from the middle of a road ' + (o.half * 2).toFixed(1) + ' m wide, seen from ' + o.cam + ' m', !beyond(o), o));
    const b = await Promise.all([race(2, true), race(3, true)]); C.check('B known answer: a camera that never changes sides stands beyond the wall on ' + b.filter(beyond).length + ' tracks of 2', b.filter(beyond).length > 0, b);
  }
  if (ONLY.includes('C')) {
    const P = await openPage(browser, dev.origin, { q: 'live=on', size: { width: 390, height: 664 } }); pages.push(P); await P.until(() => window.__loop.versus.V.open === true, 30000); await P.tap('[data-action="vs"]'); await P.tap('[data-action="vs-quick"]'); await P.until(() => window.__loop.app.state === 'drive', 30000); await P.drive('grip', NUMBERS[SET[0].index].grip);
    let lit = 0; for (let i = 0; i < 60; i++) { if (await P.ev(() => !!document.querySelector('#hud .nudge, #fs.nudge'))) lit++; await sleep(500); } C.check('C half a minute of a player\'s first race: the full screen button never lights up', lit === 0, lit); await P.ctx.close();
  }
  C.check('no fault in any page', pages.every(p => !p.errors.length), pages.flatMap(p => p.errors).slice(0, 3));
} catch (e) { C.check('no throw: ' + (e.stack || e).toString().slice(0, 500), false); } finally { for (const b of bots) b.stop(); await browser.close(); await dev.stop(); }
process.exit(C.done() ? 0 : 1);
