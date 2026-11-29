/* A LOOK AT THE PARK TWICE THE SIZE: the plan from above with the lines
   the hands drive, and the start at 390x844 and 1280x720 at dusk and at
   night, after five seconds driving straight on. Pictures, not measures.
   node game/test/park2/look.js [plan|start|all]   writes review/park2/shots/ */
import path from 'node:path';
import * as P from './lib.js';
const what = process.argv[2] || 'all';
const env = await P.start();
if (what === 'plan' || what === 'all') {
  const pg = await P.parkPage2(env, { width: 1200, height: 860 }, 'preset=dawn&fx=none'), page = pg.page;
  await page.evaluate(() => { window.__feel.draw = false; window.__loop.save.setParkSeen(); window.__loop.action('free'); });
  await P.runFrames(page, 5);
  const lines = await page.evaluate(() => {
    const F = window.__feel, sc = F.scene, cam = sc.camera, R = window.__hands, T = sc.THREE;
    document.getElementById('ui').style.visibility = 'hidden';
    sc.scene.fog.near = 5000; sc.scene.fog.far = 9000;
    cam.fov = 46; cam.aspect = 1200 / 860; cam.near = 1; cam.far = 2000; cam.position.set(62, 380, -45.01); cam.up.set(0, 0, -1); cam.lookAt(62, 0, -45); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    sc.render();
    const v = new T.Vector3(), px = p => { v.set(p.x, 0, p.z).project(cam); return [Math.round((v.x * 0.5 + 0.5) * 1200), Math.round((-v.y * 0.5 + 0.5) * 860)]; };
    const L = R.lines, sets = { donut: L.donut(2), eight: L.eight(3), slalom: L.slalom(5.5, 4), wall: L.wall(1.2), gate: L.gate(true, { off: -3, lead: 16, dir: -1 }).path, open: L.open(1.5), tour: L.tour(), ring: L.ring(1.2), trap: L.trap() };
    return Object.fromEntries(Object.entries(sets).map(([k, pts]) => [k, pts.filter((_, i) => i % 3 === 0).map(px)]));
  });
  await page.evaluate(lines => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 860; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;pointer-events:none';
    const g = c.getContext('2d'), col = { donut: '#19d8ff', eight: '#ff2d8a', slalom: '#ffd34d', wall: '#ff8a3c', gate: '#9be31c', open: '#ffffff', tour: '#c9a0ff', ring: '#b07cff', trap: '#ff5a5a' };
    g.lineWidth = 2; g.font = '700 15px system-ui, sans-serif';
    let y = 24;
    for (const k of Object.keys(lines)) { g.strokeStyle = col[k]; g.globalAlpha = 0.9; g.beginPath(); lines[k].forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.fillStyle = col[k]; g.fillText(({ open: 'slide and chain', gate: 'gate (long run)', ring: 'big loop', trap: 'speed trap' })[k] || k, 16, y); y += 20; }
    document.body.appendChild(c);
  }, lines);
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(P.shots2, 'plan.png'), timeout: 180000 });
  await pg.close();
  console.log('review/park2/shots/plan.png');
}
if (what === 'start' || what === 'all') {
  const loan = process.argv.includes('--loan'), q = (process.argv.includes('--main') ? '' : 'park=2') + (process.argv.includes('--shipped') ? (process.argv.includes('--main') ? '' : '&') + 'pads=2&map=1' : '');
  for (const vp of [{ width: 390, height: 844 }, { width: 1280, height: 720 }]) for (const preset of ['dusk', 'night']) {
    const pg = await P.parkPage(env, vp, (q ? q + '&' : '') + 'first=2&preset=' + preset, { touch: true }), page = pg.page;
    await page.evaluate(loan => { window.__loop.save.setParkSeen(); if (loan) { window.__loop.startFree({ loan: true }); } else window.__loop.action('free'); }, loan);
    await P.runFrames(page, 20);
    const tag = P.tag(vp) + (q ? '' : '-main');
    await page.screenshot({ path: path.join(P.shots2, tag + '-start-' + preset + '.png'), timeout: 180000 });
    /* a first press sets it off (the car waits on the line for one), then straight on for five seconds */
    await page.evaluate(() => { const I = window.__feel.input.touch; if (I.pads) I.press('go', true); else I.press('right', true); }); await P.runFrames(page, 4); await page.evaluate(() => { const I = window.__feel.input.touch; if (!I.pads) I.press('right', false); });
    await P.runFrames(page, 296);
    await page.screenshot({ path: path.join(P.shots2, tag + '-5s-' + preset + '.png'), timeout: 180000 });
    console.log(P.tag(vp), preset, pg.errors.slice(0, 3));
    await pg.close();
  }
}
if (what === 'readout') {
  /* the readout as the loop and the trap count, on a phone at night, the shipped controls */
  for (const [line, args, secs, name] of [['ring', [2], 26, 'ring'], ['trap', [{ diag: true }], 22.6, 'trap']]) {
    const pg = await P.parkPage2(env, { width: 390, height: 844 }, 'first=2&pads=2&map=1&preset=night', { touch: true }), page = pg.page;
    await page.evaluate(() => { const L = window.__loop; L.save.setParkSeen(); L.action('title'); L.startFree({ loan: true }); });
    const meddle = name === 'trap' ? "const T = window.__loop.app.ground.park.trap, c = world.car; if (mem.done) return; if (c.z < T.z - 4) { mem.done = true; return; } if (c.z > T.z && c.x > -35 && c.z < 92) { const ax = -40, az = 88, bx = T.x + 4, bz = T.z, l = Math.hypot(bx - ax, bz - az), tx = bx + (bx - ax) / l * 40, tz = bz + (bz - az) / l * 40, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), lx = -Math.cos(c.yaw), lz = Math.sin(c.yaw), dx = tx - c.x, dz = tz - c.z, e = -Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * 180 / Math.PI; if (Math.abs(e) < 45) { out.steer = Math.max(-0.6, Math.min(0.6, Math.round(e / 8 * 1000) / 1000)); out.handbrake = 0; out.throttle = 1; } }" : null;
    await P.drive(page, { keep: true, line, args, seconds: secs, tail: 0, noRec: true, meddle });
    await page.evaluate(() => { window.__feel.draw = true; });
    await P.runFrames(page, 2);
    await page.screenshot({ path: path.join(P.shots2, '390x844-readout-' + name + '.png'), timeout: 180000 });
    console.log('readout', name, await page.evaluate(() => { const J = window.__loop.park().state; return JSON.stringify(J.live); }));
    await pg.close();
  }
}
await env.close();
