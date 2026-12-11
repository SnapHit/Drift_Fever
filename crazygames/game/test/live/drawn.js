/* OTHER CARS ARE DRAWN ON THEIR SENDERS' TRUE PATH (briefs/PARK-LIVE.md:
   "other cars are drawn within a metre of their senders' true path at
   150 ms"). The real room under wrangler dev behind the delay proxy
   (proxy.js), one link at a time: 20, 150 and 300 ms round trip each
   way, a quarter of the one way time more as jitter. A Node player
   drives the park's loan by the park's hands (bots.js) and keeps its
   true path with the wall clock; the shipped game, opened through the
   same proxy with ?live=on, draws it. Each frame the probe reads where
   the scene really placed that car (its group's position in
   render/others.js) and measures:
     path  the distance to the nearest point of the sender's true path in
           the three seconds before (the bar, at 150 ms: the 99th
           percentile within 1 m; the worst and the count over 1 m reported)
     lag   the distance to where the sender truly was at that moment
           (reported: the cost of drawing in the past over two links)
   Known answer: the same drawn positions measured against a second
   player's path (another line) are far off it, so the measure can see a
   car in the wrong place.

   node game/test/live/drawn.js [20,150,300] */
import { startDev, sleep, until, checker } from './lib.js';
import { startProxy } from './proxy.js';
import { browser, livePage, runFor } from './page.js';
import { bot } from './bots.js';

const C = checker('drawn');
const LINKS = (process.argv[2] || '20,150,300').split(',').map(Number);
const SECONDS = +(process.env.DRAWN_S || 30);
const out = {};
function nearest(path, x, z, t, back) {
  let best = Infinity, j = path.length - 1;
  while (j > 0 && path[j].t > t) j--;
  for (let i = j; i > 0 && path[i].t > t - back; i--) {
    const a = path[i - 1], b = path[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const k = L2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(a.x + dx * k - x, a.z + dz * k - z));
  }
  return { d: best, at: path[j] };
}
function stats(v) {
  if (!v.length) return { n: 0 };
  const s = v.slice().sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(s.length * p))];
  return { n: s.length, p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), p99: +q(0.99).toFixed(3), worst: +s[s.length - 1].toFixed(3), over1m: s.filter(x => x > 1).length };
}

const dev = await startDev(8851, { ROOMS_OPEN: 'true' });
const env = await browser();
try {
  for (const rtt of LINKS) {
    console.log('\n' + rtt + ' ms round trip each way');
    const px = await startProxy(8852, 8851, { rtt, jitter: 0.25, seed: rtt + 1 });
    const sender = bot(px.origin, { name: 'Sender', line: 'tour' }).start();
    const other = bot(px.origin, { name: 'Other', line: 'donut' }).start();
    const p = await livePage(env, px.origin, { width: 844, height: 390 }, 'live=on&adapt=0', { touch: true });
    await until(() => sender.live.count === 3, 20000);
    await runFor(p.page, 2500);
    const rows = await runFor(p.page, SECONDS * 1000, "const L2 = L.live; const s = L2.U.list.find(o => o.name === 'Sender'); if (!s) return null; const r = F.scene.others().root(s.id); return r && r.visible ? { t: Date.now(), x: r.position.x, z: r.position.z, ahead: s.ahead || 0, delay: s.delay } : null;");
    const got = rows.filter(Boolean);
    const path = [], lag = [], wrong = [], ahead = [];
    for (const r of got) {
      const n = nearest(sender.path, r.x, r.z, r.t, 3000);
      if (!n.at || r.t - sender.path[0].t < 3000) continue;
      path.push(n.d); lag.push(Math.hypot(n.at.x - r.x, n.at.z - r.z)); ahead.push(r.ahead);
      wrong.push(nearest(other.path, r.x, r.z, r.t, 3000).d);
    }
    const res = { rtt, frames: got.length, path: stats(path), lag: stats(lag), wrongCar: stats(wrong), extrapolatedShare: +(ahead.filter(a => a > 0).length / Math.max(1, ahead.length)).toFixed(3), interpDelayMs: stats(got.map(r => r.delay)) };
    out[rtt] = res;
    console.log(JSON.stringify(res));
    if (rtt === 150) C.check('150 ms: drawn within a metre of the true path (99th percentile)', res.path.n > 300 && res.path.p99 <= 1, res.path);
    else C.check(rtt + ' ms: measured over ' + res.path.n + ' frames', res.path.n > 300, res.path);
    C.check(rtt + ' ms known answer: against another player\'s path the same frames are far off (median over 1 m)', res.wrongCar.p50 > 1, res.wrongCar);
    sender.stop(); other.stop(); await p.close(); await px.close(); await sleep(800);
  }
} finally { await env.browser.close(); await dev.stop(); }
process.exit(C.done({ results: out, seconds: SECONDS }) ? 0 : 1);
