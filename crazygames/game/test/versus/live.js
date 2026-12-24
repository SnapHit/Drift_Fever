/* A RACE ON THE LIVE SITE (briefs/VERSUS.md, 25 December 2026). Every
   other probe of the mode runs the Worker under wrangler dev, which is
   Cloudflare's own program and not Cloudflare. This one runs two scripted
   players, on the game's own client, against the site as it is deployed,
   and asks what only the real one can answer:
     1. a host alone and silent for over a minute (the room asleep: it
        forgets all but its storage and its sockets) is still there, and so
        is the track it chose before that;
     2. the host then puts the page away to send the link and its line goes;
        the friend opens the link meanwhile, both fall silent again, and the
        host gets the seat back and each sees the other;
     3. both are told the same winner by the same times, the winner's line
        having gone dead for some seconds in the middle;
     4. a rematch after more than a minute on the results, on the track the
        first to ask chose;
     5. the first home wins although its line was dead as it crossed;
     6. the link says the race has gone afterwards.
   Known answers: a code nobody has is told so at once, so a room that had
   forgotten could not pass 1, 2 or 4; and a claim quicker than any car is
   not believed.
   NOBODY PLAYING SEES IT: a race is reached by its code alone, and nobody
   is looked for or called here. It spends about 75 s of the day's racing
   (VS.DAY_SECS), writes a few dozen rows and posts no recorded run.

   A sandbox lets a socket out only through its proxy, which Node's own
   WebSocket does not use, so the lines are opened by hand here; that also
   lets one be cut, or go dead with nothing said, as a phone's does.

   node game/test/versus/live.js [--origin https://driftfever.com] [--quiet 75]   (from crazygames/) */
import net from 'node:net';
import tls from 'node:tls';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { checker, code, key, player, sleep, until, SET } from './lib.js';
import { encodeFin } from '../../src/versus/rules.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const ORIGIN = arg('--origin', 'https://driftfever.com'), QUIET = +arg('--quiet', 75) * 1000;
const PROXY = process.env.HTTPS_PROXY ? new URL(process.env.HTTPS_PROXY) : null, CAS = [process.env.NODE_EXTRA_CA_CERTS, path.join(os.homedir(), '.ccr', 'ca-bundle.crt')].find(f => f && fs.existsSync(f));
const T0 = Date.now(), say = s => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + '  ' + s);

/* ONE PHONE'S LINE: { WS, cut (ms), dead (ms) }. cut: every socket torn away, and none opens for that long. dead: they stay open and carry nothing either way, and nobody is told */
function line() {
  const L = { shut: 0, mute: 0, live: new Set() }, now = () => performance.now();
  L.cut = ms => { L.shut = now() + ms; for (const w of [...L.live]) w.tear(); };
  L.dead = ms => { L.mute = now() + ms; };
  L.WS = class {
    constructor(url) {
      const u = new URL(url), plain = u.protocol === 'ws:', host = u.hostname, port = +u.port || (plain ? 80 : 443);   // plain: a Worker on this machine (--origin http://127.0.0.1:8787), to try this file out
      this.readyState = 0; this.buf = Buffer.alloc(0); this.up = false; L.live.add(this);
      const gone = this.gone = () => { L.live.delete(this); if (this.readyState === 3) return; this.readyState = 3; if (this.onclose) this.onclose({ code: this.code || 1006 }); };
      this.tear = () => { if (this.tcp) this.tcp.destroy(); if (this.t) this.t.destroy(); gone(); };
      if (now() < Math.max(L.shut, L.mute)) { setTimeout(gone, now() < L.shut ? 20 : L.mute - now()); return; }   // no network: refused at once, or never answered
      const ask = t => t.write(['GET ' + u.pathname + u.search + ' HTTP/1.1', 'Host: ' + u.host, 'Origin: http' + (plain ? '' : 's') + '://' + u.host, 'Connection: Upgrade', 'Upgrade: websocket', 'Sec-WebSocket-Version: 13', 'Sec-WebSocket-Key: ' + crypto.randomBytes(16).toString('base64'), '', ''].join('\r\n'));
      const secure = tcp => {
        if (plain) { this.t = tcp; tcp.on('data', d => this.took(d)); ask(tcp); return; }
        const t = this.t = tls.connect({ socket: tcp, servername: host, ca: CAS ? fs.readFileSync(CAS) : undefined, ALPNProtocols: ['http/1.1'] }, () => ask(t));
        t.on('error', gone); t.on('close', gone); t.on('data', d => this.took(d));
      };
      const through = PROXY && !plain, tcp = this.tcp = through ? net.connect(+PROXY.port, PROXY.hostname, () => tcp.write('CONNECT ' + host + ':' + port + ' HTTP/1.1\r\nHost: ' + host + ':' + port + '\r\n\r\n')) : net.connect(port, host, () => secure(tcp));
      tcp.on('error', gone); tcp.on('close', gone);
      if (through) { let head = ''; const first = d => { head += d.toString('latin1'); if (!head.includes('\r\n\r\n')) return; tcp.off('data', first); if (/^HTTP\/1\.\d 200/.test(head)) secure(tcp); else this.tear(); }; tcp.on('data', first); }
    }
    took(d) {
      if (now() < L.mute) return;   // lost: the client gives a dead line up and opens another, so nothing of it is waited for
      this.buf = Buffer.concat([this.buf, d]);
      if (!this.up) {
        const i = this.buf.indexOf('\r\n\r\n'); if (i < 0) return;
        if (!/^HTTP\/1\.1 101/.test(this.buf.toString('latin1', 0, i))) { this.tear(); return; }
        this.buf = this.buf.subarray(i + 4); this.up = true; this.readyState = 1; if (this.onopen) this.onopen({});
      }
      for (;;) {
        const b = this.buf; if (b.length < 2) return;
        let n = b[1] & 127, o = 2; if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; }
        if (b.length < o + n) return;
        const op = b[0] & 15, body = Buffer.from(b.subarray(o, o + n)); this.buf = b.subarray(o + n);
        if (op === 8) { this.code = n >= 2 ? body.readUInt16BE(0) : 1005; this.t.end(); }
        else if (op === 9) this.frame(10, body);
        else if ((op === 1 || op === 2) && this.onmessage) this.onmessage({ data: op === 1 ? body.toString() : body.buffer.slice(body.byteOffset, body.byteOffset + n) });
      }
    }
    frame(op, d) {
      if (now() < L.mute || !this.t || this.t.destroyed) return;
      const b = Buffer.from(d), m = crypto.randomBytes(4), h = b.length < 126 ? Buffer.from([128 | op, 128 | b.length]) : Buffer.from([128 | op, 254, b.length >> 8, b.length & 255]);
      this.t.write(Buffer.concat([h, m, b.map((v, i) => v ^ m[i & 3])]));
    }
    send(d) { if (this.readyState !== 1) throw new Error('not open'); this.frame(typeof d === 'string' ? 1 : 2, d); }
    /* the server hears of it once the line carries anything again */
    close(c) { if (this.readyState >= 2) return; this.readyState = 2; const bye = () => { this.frame(8, Buffer.from([(c || 1000) >> 8, (c || 1000) & 255])); setTimeout(this.tear, 300); }; if (now() < L.mute) { setTimeout(bye, L.mute - now() + 50); this.readyState = 3; if (this.onclose) this.onclose({ code: 1006 }); } else bye(); }
  };
  return L;
}

const C = checker('live'), c = code(), A = line(), B = line(), here = (p, i) => !!(p.S.seats[i] && p.S.seats[i].here);
const timed = async (f, ms) => { const t = Date.now(), ok = await until(f, ms); return ok ? Date.now() - t : null; };
let dead = 0;
/* both drive to the line and claim it at their times, ms; at: { ms into the race: what happens then } */
async function race(a, b, ta, tb, at) {
  const M = SET[a.S.track].metres, late = Object.entries(at || {}).map(([ms, f]) => until(() => a.r.clock() >= +ms, 60000).then(f));
  await Promise.all([[a, ta], [b, tb]].map(async ([p, t]) => { p.drive(x => M * x / t); await until(() => p.r.clock() >= t, t + 20000); p.stopDriving(); p.r.finish(t); }));
  await Promise.all(late);
  await until(() => a.S.over && b.S.over, 20000);
  return [a.S.verdict, b.S.verdict];
}
const agree = (va, vb, won, by) => !!va && !!vb && va.won === won && vb.won === !won && va.ms.join() === vb.ms.join() && va.margin === by && vb.margin === by && va.why === 'line';
const told = v => v && { won: v.won, by: v.margin, photo: v.photo, times: v.ms, why: v.why };

say('the race ' + c + ' on ' + ORIGIN);
const lost = player(ORIGIN, { code: code(), as: 'guest', WebSocket: line().WS, key: key('livenobody') });
C.check('known answer: a code nobody has is told that the race has gone', !!(await lost.wait('no', 15000)) && lost.S.why === 'gone', lost.S.why); lost.stop();

const a = player(ORIGIN, { code: c, as: 'host', track: 3, WebSocket: A.WS, key: key('livehost') });
C.check('the host is let in', !!(await a.wait('hi', 15000)), a.S.why || Math.round(a.S.clock.rtt)); if (a.S.state !== 'in') { C.done(); process.exit(1); }
C.check('the track the host asked for with its greeting is the race\'s', a.S.track === 3, a.S.track); await sleep(1200); a.r.choose(1); await sleep(300); a.r.ready(); const opens = a.r.link.dead;
say('the host waits, silent, ' + QUIET / 1000 + ' s'); await sleep(QUIET);
C.check('1 the host is still in after ' + QUIET / 1000 + ' s of silence, on the same line', a.S.state === 'in' && a.got('hi').length === 1 && a.r.link.dead === opens, { state: a.S.state, greetings: a.got('hi').length });

say('the host puts the page away and its line goes'); a.r.hide(); await sleep(400); A.cut(QUIET); await sleep(QUIET * 0.3);
const b = player(ORIGIN, { code: c, as: 'guest', WebSocket: B.WS, key: key('livefriend') }); const t1 = Date.now(); await b.wait('hi', 15000);
C.check('2 the friend opens the link: the race is there, its host named and away', b.S.state === 'in' && b.S.seat === 1 && b.S.names[0] === a.S.names[0] && !!b.S.seats[0] && !here(b, 0), { ms: Date.now() - t1, host: b.S.names[0], here: here(b, 0) });
C.check('2 and is shown the track the host changed to, before the room slept and before its line went', b.S.track === 1, b.S.track);
await sleep(QUIET * 0.75);
a.r.show(); const back = await timed(() => a.S.state === 'in' && here(b, 0) && here(a, 1), 12000);
C.check('2 the host is back in the same seat, and each sees the other', back !== null && a.S.seat === 0, { ms: back, friend: a.S.names[1] });
a.r.choose(4); await b.wait('track', 8000); a.r.choose(0); const heard = await timed(() => b.S.track === 0, 8000); C.check('2 the host may still choose with the friend there, who hears of it', heard !== null && a.S.track === 0, { ms: heard, track: b.S.track });
a.r.ready(); await sleep(300); b.r.ready(); const go = await timed(() => a.got('go').length && b.got('go').length, 8000);
C.check('3 the start is called to both, for the same instant', go !== null && a.S.start === b.S.start, { rtt: [a, b].map(p => Math.round(p.S.clock.rtt)), apart: a.S.start - b.S.start });
a.r.choose(2); await sleep(400); C.check('3 on the track chosen last; once the start is called it is too late to choose', a.S.track === 0 && b.S.track === 0, [a.S.track, b.S.track]);

/* the friend first by 180 ms, after 3.5 s in which its line carried nothing */
const F = SET[a.S.track].floor + 2500; dead = b.r.link.dead;
let [va, vb] = await race(a, b, F + 180, F, { [F * 0.4]: () => { say('the friend\'s line goes dead for 3.5 s'); B.dead(3500); } });
C.check('3 both are told the same: the friend, by 0.180 s', agree(va, vb, false, 180), { host: told(va), friend: told(vb) });
C.check('3 the friend\'s phone found the dead line out by itself and opened another', b.r.link.dead > dead && b.got('hi').length > 1, { dead: b.r.link.dead - dead, greetings: b.got('hi').length });
C.check('3 each saw the other drive', !!a.S.them && !!b.S.them && a.S.them.dist > 900 && b.S.them.dist > 900, [a, b].map(p => p.S.them && Math.round(p.S.them.dist)));

say('both sit on the results, silent, ' + QUIET / 1000 + ' s'); await sleep(QUIET);
a.r.again(3); await until(() => b.S.after === 3, 6000); C.check('4 one asks for another race, on a track of its choosing: the other is told which', b.S.after === 3, b.S.after); b.r.again(2); const next = await timed(() => a.got('next').length && b.got('next').length, 8000);
C.check('4 a rematch after ' + QUIET / 1000 + ' s, on the track the first to ask chose', next !== null && a.S.n === 1 && b.S.n === 1 && a.S.track === 3 && b.S.track === 3, { ms: next, track: SET[a.S.track].index + 1 });
a.r.ready(); b.r.ready(); await until(() => a.got('go').length > 1 && b.got('go').length > 1, 8000);

/* the host first by 0.4 s, its line dead from 1.2 s before the line to 2.8 s after it. A claim no car could make comes first */
const G = SET[a.S.track].floor + 2500;
[va, vb] = await race(a, b, G, G + 400, { [G * 0.3]: () => { a.r.link.send(encodeFin(a.S.n, 9000)); }, [G - 1200]: () => { say('the host\'s line goes dead just before the line, for 4 s'); A.dead(4000); } });
C.check('5 the first home wins, its line dead as it crossed', agree(va, vb, true, 400), { host: told(va), friend: told(vb) });
C.check('5 known answer: a claim of 9 s was not believed', !!va && va.ms[0] === G, va && va.ms);

a.bye(); await until(() => b.got('seat').some(e => e.left) || b.S.state === 'over', 6000); C.check('6 the friend is told that the host has gone', !b.S.seats[0] || b.S.state === 'over', b.S.why || 'left'); b.bye(); await sleep(1500);
const after = player(ORIGIN, { code: c, as: 'guest', WebSocket: line().WS, key: key('livelate') }); await after.wait('no', 15000);
C.check('6 the link afterwards: the race has gone', after.S.why === 'gone', after.S.why); after.stop();
C.check('nothing threw in either phone', !a.faults.length && !b.faults.length, [...a.faults, ...b.faults].map(String).slice(0, 3));
process.exit(C.done({ origin: ORIGIN, quiet: QUIET / 1000 }) ? 0 : 1);
