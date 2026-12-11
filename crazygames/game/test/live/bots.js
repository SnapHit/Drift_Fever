/* NODE PLAYERS FOR THE LIVE BROWSER PROBES, each the game's own live
   client (src/live/client.js):
     driven  the park's loan driven by the park's scripted hands (driver.js), in real time
     shadow  sits beside the page's own car (read from the page ten times a
             second) at an offset, sliding or not, so the page meets it at once
     circle  slides round a circle at a set speed
     still   stands where it is put
   Every event the client hears is kept, with the time. */
import { createLive } from '../../src/live/client.js';
import { FLAG } from '../../src/live/protocol.js';
import { createDriver } from './driver.js';

export function bot(origin, o) {
  const events = [];
  const live = createLive({ origin, name: o.name, look: o.look || [4, 3, 2, 1, 0], code: o.code || null, WebSocket, fetch, onEvent: e => events.push(Object.assign({ at: Date.now() }, e)) });
  const path = [];
  let timer = null, d = o.line ? createDriver(o.line) : null, simT = 0, t0 = 0, shadowPose = null, busy = false;
  const B = {
    live, events, path, offset: o.offset || { fwd: 0, side: 4 }, sliding: !!o.sliding, at: o.at || null,
    start() {
      live.start(); t0 = performance.now(); simT = 0;
      timer = setInterval(async () => {
        if (d) {
          const t = (performance.now() - t0) / 1000;
          while (simT + d.STEP <= t) { d.step(); simT += d.STEP; const p = d.pose(); path.push({ t: Date.now() - (t - simT) * 1000, x: p.x, z: p.z }); }
          if (path.length > 120 * 120) path.splice(0, path.length - 120 * 90);
          live.tick(d.pose());
        } else if (o.page) {
          if (!busy) { busy = true; o.page.evaluate(() => { const c = window.__feel.world.car; return { x: c.x, z: c.z, yaw: c.yaw, speed: c.speed }; }).then(p => { shadowPose = p; busy = false; }).catch(() => { busy = false; }); }
          if (shadowPose) {
            const p = shadowPose, fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
            const x = p.x + fx * B.offset.fwd + rx * B.offset.side, z = p.z + fz * B.offset.fwd + rz * B.offset.side;
            live.tick({ x, z, yaw: p.yaw + (B.sliding ? 0.5 : 0), speed: Math.max(p.speed, B.sliding ? 15 : 0), slip: B.sliding ? 0.5 : 0, steer: B.sliding ? 0.3 : 0, flags: B.sliding ? FLAG.SLIDING | FLAG.DRIFTING : 0 });
          }
        } else if (o.circle) {
          /* round a circle, sliding: { x, z, r, v (m/s), phase } */
          const q = o.circle, t = (performance.now() - t0) / 1000, a = (q.phase || 0) + t * q.v / q.r;
          const x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r;
          live.tick({ x, z, yaw: -Math.atan2(-Math.sin(a), Math.cos(a)) + 0.45, speed: q.v, slip: 0.45, steer: 0.4, flags: FLAG.SLIDING | FLAG.DRIFTING });
        } else if (B.at) live.tick({ x: B.at.x, z: B.at.z, yaw: B.at.yaw || 0, speed: 0, slip: 0, steer: 0, flags: 0 });
      }, 1000 / 60);
      return B;
    },
    stop() { clearInterval(timer); live.stop(); },
    kill() { clearInterval(timer); const ws = live.S.ws; live.S.want = false; if (ws) { ws.onclose = null; ws.onerror = null; try { ws.close(); } catch (e) { /* gone */ } } },
    got: type => events.filter(e => e.type === type),
  };
  return B;
}
