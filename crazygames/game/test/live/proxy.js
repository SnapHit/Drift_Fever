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
  function pipe(from, to) {
    let last = 0;
    from.on('data', chunk => {
      const at = Math.max(last, Date.now() + oneWay + rnd() * jit);
      last = at;
      setTimeout(() => { if (!to.destroyed) to.write(chunk); }, Math.max(0, at - Date.now()));
    });
    from.on('end', () => setTimeout(() => to.end(), Math.max(0, last - Date.now()) + 1));
    from.on('error', () => to.destroy());
  }
  const server = net.createServer(client => {
    const up = net.connect(target, '127.0.0.1');
    socks.add(client); socks.add(up);
    client.on('close', () => { socks.delete(client); up.destroy(); });
    up.on('close', () => { socks.delete(up); client.destroy(); });
    pipe(client, up); pipe(up, client);
  });
  return new Promise(resolve => server.listen(listen, '127.0.0.1', () => resolve({
    origin: 'http://127.0.0.1:' + listen,
    close: () => new Promise(r => { for (const s of socks) s.destroy(); server.close(() => r()); }),
  })));
}
