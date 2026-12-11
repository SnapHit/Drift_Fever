/* A DELAY PROXY FOR THE LIVE PROBES: a TCP relay in front of wrangler dev
   that holds every chunk, each way, for half the link's round trip plus a
   random jitter, and keeps each direction in order (as TCP does on a real
   network: a late chunk holds back the ones behind it).

     const p = await startProxy(listenPort, targetPort, { rtt: 150, jitter: 0.25 })
       rtt     ms the round trip adds (half each way)
       jitter  each chunk waits up to this share of the one way time more, at random

   So a pose from one phone to another crosses two links: phone to room
   and room to phone, one way each. */
import net from 'node:net';

export function startProxy(listen, target, o) {
  const oneWay = (o.rtt || 0) / 2, jit = (o.jitter === undefined ? 0.25 : o.jitter) * oneWay;
  let seed = o.seed || 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const socks = new Set();
  /* one direction: each chunk held, in order (one queue and one timer, so nothing can overtake); the far side is ended or dropped only once everything before it has been written */
  function pipe(from, to) {
    const q = [];
    let last = 0, timer = null, ending = null;
    function drain() {
      timer = null;
      const now = Date.now();
      while (q.length && q[0].at <= now) { const c = q.shift(); if (!to.destroyed) to.write(c.chunk); }
      if (q.length) timer = setTimeout(drain, Math.max(1, q[0].at - now));
      else if (ending) { const f = ending; ending = null; f(); }
    }
    from.on('data', chunk => {
      const at = Math.max(last, Date.now() + oneWay + rnd() * jit);
      last = at; q.push({ at, chunk });
      if (!timer) timer = setTimeout(drain, Math.max(1, q[0].at - Date.now()));
    });
    const finish = fn => { if (!q.length && !timer) fn(); else ending = fn; };
    from.on('end', () => finish(() => { if (!to.destroyed) to.end(); }));
    from.on('close', () => finish(() => { if (!to.destroyed) to.end(); setTimeout(() => to.destroy(), 2000); }));
    from.on('error', () => { /* close follows */ });
  }
  const server = net.createServer(client => {
    const up = net.connect(target, '127.0.0.1');
    socks.add(client); socks.add(up);
    client.on('close', () => socks.delete(client));
    up.on('close', () => socks.delete(up));
    pipe(client, up); pipe(up, client);
  });
  return new Promise(resolve => server.listen(listen, '127.0.0.1', () => resolve({
    origin: 'http://127.0.0.1:' + listen,
    close: () => new Promise(r => { for (const s of socks) s.destroy(); server.close(() => r()); }),
  })));
}
