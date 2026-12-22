/* PICTURES UPRIGHT (23 December 2026): the same moment of the same drive
   on career track 1 and a tight Pro track, the park, at three sizes. For
   looking at. node game/test/upright/shots.js --out dir [--tracks 0,8] */
import fs from 'node:fs'; import path from 'node:path'; import * as R from '../feel/lib.js';
const a = process.argv, get = (k, d) => a.includes(k) ? a[a.indexOf(k) + 1] : d, OUT = get('--out', '/tmp/up'), TRACKS = get('--tracks', '0,8').split(',').map(Number);
fs.mkdirSync(OUT, { recursive: true });
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&live=off', env = await R.start();
try { for (const [w, h] of [[412, 785], [375, 547]]) {
  const pg = await R.openPage(env, { width: w, height: h }, Q, { touch: true }), p = pg.page; await p.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
  const step = (n, d) => p.evaluate(([n, d]) => { const F = window.__feel; window.__clock = window.__clock || 1000; F.draw = false; for (let i = 0; i < n; i++) { if (i === n - 1) F.draw = d; window.__clock += 1000 / 60; F.frame(window.__clock); } F.draw = false; }, [n, d]);
  await step(400, true); await p.screenshot({ path: path.join(OUT, w + '-park.png'), timeout: 120000 });
  for (const t of TRACKS) {
    await p.evaluate(t => { const L = window.__loop; L.startRun(L.careerSpec(t)); }, t);
    await p.evaluate(() => { const F = window.__feel, L = window.__loop; F.draw = false; for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } });
    /* a scripted player drives; pictures 1 s before and just into the first tight corner after 6 s */
    await p.evaluate(() => { window.__feel.setDriver({ player: 'grip' }); });
    const ok = await p.evaluate(() => { const F = window.__feel, L = window.__loop.app.ground.length, C = window.__loop.app.ground.corners.filter(k => k.radius < 50); for (let i = 0; i < 2400; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); const s = F.world.car.speed, k = C.find(k => { const d = (k.from - F.world.along + L) % L; return i > 360 && s > 15 && d < s && d > s * 0.8; }); if (k) return { r: k.radius, at: Math.round(F.world.along), v: Math.round(s * 3.6), n: i }; } return 'none'; });
    await step(1, true); await p.screenshot({ path: path.join(OUT, w + '-track' + (t + 1) + '-before.png'), timeout: 120000 });
    await step(66, true); await p.screenshot({ path: path.join(OUT, w + '-track' + (t + 1) + '-at.png'), timeout: 120000 }); console.log(w, t + 1, JSON.stringify(ok));
    await p.evaluate(() => window.__feel.setDriver(null));
    await p.evaluate(() => window.__loop.action('title'));
  }
  if (pg.errors.length) console.log(pg.errors.slice(0, 3)); await pg.close();
} } finally { await env.close(); }
process.exit(0);
