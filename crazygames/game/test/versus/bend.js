/* A LINE BENT AT WILL, AND A PLAYER WHO SAYS EXACTLY WHAT HE IS TOLD TO
   (made by the independent tester of 24 December 2026, kept as probes).

   raw()        a player that speaks the room's protocol by hand and
                decides nothing by itself, so an unlucky or a hostile phone
                can be played exactly
   bendProxy()  a relay in front of wrangler dev whose two directions are
                slowed, held and let go in one burst, frozen (silent, never
                closed, as when a phone changes network) or cut */
import net from 'node:net';
import { code, key, until, VS, SET } from './lib.js';
import * as R from '../../src/versus/rules.js';

/* which page a phone is, as the game's client says it: the time it joined, so the later of two is the newer window */
let lastPage = 0; const stamp = () => { lastPage = Math.max(lastPage + 1, Date.now()); return lastPage.toString(36).padStart(8, '0').slice(-8); };
export function raw(origin, o) {
  const P = { page: o.page || stamp(), key: o.key || key('raw'), msgs: [], closed: null, seat: -1, token: o.token || null, start: 0, track: 0, n: 0 };
  const ws = new WebSocket(origin.replace(/^http/, 'ws') + VS.RACE + '?code=' + o.code + '&as=' + (o.as || 'guest')); ws.binaryType = 'arraybuffer'; P.ws = ws;
  ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: VS.TALK, key: P.key, look: [0, 0, 0, 0, 0], page: P.page, ...(P.token ? { token: P.token } : {}) }));
  ws.onmessage = e => {
    const at = Date.now();
    if (typeof e.data !== 'string') { P.msgs.push({ at, t: 'bin', b: new Uint8Array(e.data) }); return; }
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data); P.msgs.push({ at, ...m });
    if (m.t === 'hi') { P.seat = m.seat; P.token = m.token; P.start = m.start; P.track = m.track; P.n = m.n; }
    if (m.t === 'go') { P.start = m.start; P.track = m.track; P.n = m.n; }
    if (m.t === 'off') P.start = 0;
    if (m.t === 'track') P.track = m.track;
    if (m.t === 'next') { P.start = 0; P.track = m.track; P.n = m.n; }
  };
  ws.onclose = e => { P.closed = { code: e.code, at: Date.now() }; }; ws.onerror = () => { P.closed = P.closed || { code: 0, at: Date.now() }; };
  P.got = t => P.msgs.filter(m => m.t === t); P.last = t => P.got(t).slice(-1)[0] || null;
  P.wait = (t, ms, n) => until(() => P.got(t).length >= (n || 1) && P.got(t)[(n || 1) - 1], ms || 6000);
  P.send = d => { try { ws.send(d instanceof Uint8Array ? d : new Uint8Array(d)); } catch (e) { /* closed */ } };
  P.ready = () => P.send([R.VMSG.READY, P.n & 255, P.track]);
  P.pose = (t, dist) => P.send(R.encodeVPose({ x: 0, z: 0, yaw: 0, vx: 0, vz: -30, dist, slip: 0, steer: 0, flags: 0 }, t));
  P.fin = ms => P.send(R.encodeFin(P.n, ms));
  P.now = () => Date.now() - P.start;      // this machine's clock is the room's here
  /* drives honestly to be home at `home` ms: a place ten times a second on the true clock */
  P.drive = home => { const M = SET[P.track].metres; clearInterval(P.timer); P.timer = setInterval(() => { const t = P.now(); if (P.start && t > 0) P.pose(t, Math.max(0, Math.min(M + 40, M * t / home))); }, 100); return P; };
  P.halt = () => clearInterval(P.timer);
  P.close = () => { P.halt(); try { ws.close(1000); } catch (e) { /* closed */ } };
  return P;
}
/* two of them, ready, the start given: { a, b, code } */
export async function rawPair(origin, o) {
  const x = o || {}, c = code(), a = raw(x.originA || origin, { code: c, as: x.as || 'host' }); await a.wait('hi');
  const b = raw(x.originB || origin, { code: c, as: x.as || 'guest' }); await b.wait('hi');
  if (x.ready !== false) { a.ready(); b.ready(); await a.wait('go'); await b.wait('go'); }
  return { a, b, code: c };
}

/* o: { up, down: ms each way; jitterUp, jitterDown: ms more at random } */
export function bendProxy(listen, target, o) {
  const x = { up: 0, down: 0, jitterUp: 0, jitterDown: 0, ...(o || {}) }, socks = new Set(), pairs = new Set();
  const P = { origin: 'http://127.0.0.1:' + listen, held: { up: false, down: false }, count: 0, refuse: false };
  function pipe(from, to, dir, pr) {
    const q = []; let last = 0, timer = null, ending = null;
    const stuck = () => P.held[dir] || pr.frozen;
    function drain() {
      timer = null; const now = Date.now();
      while (q.length && q[0].at <= now && !stuck()) { const c = q.shift(); if (!to.destroyed) to.write(c.chunk); }
      if (q.length || (ending && stuck())) timer = setTimeout(drain, 5); else if (ending) { const f = ending; ending = null; f(); }
    }
    from.on('data', chunk => { const at = Math.max(last, Date.now() + x[dir] + Math.random() * x[dir === 'up' ? 'jitterUp' : 'jitterDown']); last = at; q.push({ at, chunk }); if (!timer) timer = setTimeout(drain, Math.max(1, q[0].at - Date.now())); });
    const finish = fn => { if (!q.length && !stuck()) fn(); else { ending = fn; if (!timer) timer = setTimeout(drain, 5); } };
    from.on('end', () => finish(() => { if (!to.destroyed) to.end(); }));
    from.on('close', () => finish(() => { if (!to.destroyed) to.end(); setTimeout(() => to.destroy(), 1500); }));
    from.on('error', () => { /* close follows */ });
  }
  const server = net.createServer(client => {
    if (P.refuse) { client.destroy(); return; }
    P.count++; const up = net.connect(target, '127.0.0.1'), pr = { frozen: false }; client.setNoDelay(true); up.setNoDelay(true);
    socks.add(client); socks.add(up); pairs.add(pr);
    client.on('close', () => socks.delete(client)); up.on('close', () => socks.delete(up));
    pipe(client, up, 'up', pr); pipe(up, client, 'down', pr);
  });
  P.hold = dir => { P.held[dir] = true; }; P.release = dir => { P.held[dir] = false; };
  P.freeze = () => { for (const p of pairs) p.frozen = true; };      // the connections there are now go silent both ways and are never closed; new ones work
  P.cut = () => { for (const s of socks) s.destroy(); };
  P.close = () => new Promise(r => { for (const s of socks) s.destroy(); server.close(() => r()); });
  return new Promise(r => server.listen(listen, '127.0.0.1', () => r(P)));
}
