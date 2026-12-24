/* THOUSANDS OF UNLUCKY RACES ON A WOUND CLOCK (briefs/VERSUS.md, 25
   December 2026). The other probes play one race at the speed of life; a
   fault that needs two unlucky things at once they may never meet. Here
   the room itself (worker/races.js) and two of the game's own clients
   (src/versus/client.js) run in one process, with the clock, the timers,
   the network, the Durable Object's sleep and its storage made by hand, so
   a race of a minute takes a few hundredths of a second and every one has
   its own bad luck: lines slow, stalled, cut, out for seconds, silent for
   ever; pages put away, frozen, loaded again; the room restarted; a player
   who goes. Each phone is driven as versus/mode.js drives it.

   What must hold, in every race:
     1. nothing throws, in the room or on a phone;
     2. both phones are told the same;
     3. the first over the line wins, if the room did not go 6.5 s without
        a word from it there (nor 10 s in the race), and nobody is given it
        who was behind by more than the two clocks can be wrong;
     4. nobody is left standing: two who are there and willing are given a
        start; a race that has begun has its verdict; a phone in touch
        hears it;
     5. no start is driven twice;
     6. both drive the same track, and it is the one that was chosen: the
        host's last choice before the start was called, two strangers' own,
        and after that the one the first to ask for another race asked for;
     7. when all have gone, nothing is left: no storage, no alarm, no place
        held among the open races, and few rows written.
   And the long waits at their full length: a friend's race nobody comes
   to, a host gone for good, a rematch nobody takes.
   And the place people are found: a crowd that looks, calls, answers,
   changes its mind and drops out; whoever is matched is matched with
   somebody who was told the same, two who are free and looking are offered
   each other, and no offer outlives its time.
   Known answers: a room that never waits for a silent phone, one that
   takes a page's own held up greeting for another window, and one that
   forgets the host's choice when their line goes, are caught.

   node game/test/versus/storm.js [--races 4000] [--seed 1] [--one 123 (one race, told)] [--crowd 12 (one crowd, told)]   (from crazygames/) */
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const RACES_N = +arg('--races', 4000), SEED = +arg('--seed', 1), ONE = arg('--one', null); let KNOWN = null; const realNow = Date.now.bind(Date), t0 = realNow();
registerHooks({ resolve(s, c, next) { return s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(s, c); } });

/* ---- the clock and its timers ---- */
const T = { now: 1.78e12, heap: [], id: 0, owner: null, dead: new Set() };
const up = i => { const h = T.heap; while (i) { const p = (i - 1) >> 1; if (h[p].at < h[i].at || (h[p].at === h[i].at && h[p].id < h[i].id)) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
const down = () => { const h = T.heap; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= h.length) break; const l = (a, b) => h[a].at < h[b].at || (h[a].at === h[b].at && h[a].id < h[b].id); if (k + 1 < h.length && l(k + 1, k)) k++; if (l(i, k)) break; [h[k], h[i]] = [h[i], h[k]]; i = k; } };
const push = e => { T.heap.push(e); up(T.heap.length - 1); };
const pop = () => { const h = T.heap, e = h[0], l = h.pop(); if (h.length) { h[0] = l; down(); } return e; };
const at = (ms, f, owner) => { const e = { id: ++T.id, at: Math.max(T.now, ms), f, owner: owner || null, every: 0 }; push(e); return e; };
const realImmediate = setImmediate, flush = () => new Promise(r => realImmediate(r));
Date.now = () => Math.floor(T.now);
globalThis.setTimeout = (f, ms) => { const e = at(T.now + Math.max(0, ms || 0), f, T.owner); if (T.owner) T.owner.timers = (T.owner.timers || 0) + 1; return e; };
globalThis.clearTimeout = e => { if (e && e.id && !e.off) { e.off = true; if (e.owner && !e.ran && !e.every) e.owner.timers--; } };
globalThis.setInterval = (f, ms) => { const e = at(T.now + ms, f, T.owner); e.every = ms; return e; };
globalThis.clearInterval = globalThis.clearTimeout;
let S = 1; const seed = s => { S = (s * 2654435761) >>> 0 || 1; }, rnd = () => { S = (S + 0x6D2B79F5) | 0; let t = S; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
Math.random = rnd;
const between = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)], chance = p => rnd() < p;
Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(rnd() * 256); return a; }, subtle: { digest: (n, b) => Promise.resolve(new Uint8Array(createHash('sha256').update(new Uint8Array(b.buffer || b)).digest()).buffer) } }, configurable: true });
globalThis.Response = class { constructor(b, i) { this.body = b; this.status = (i && i.status) || 200; this.webSocket = i && i.webSocket; } };
globalThis.Request = class { constructor(url) { this.url = url; } };
globalThis.WebSocketRequestResponsePair = class {};

const { races, Races } = await import('../../../../worker/races.js');
const { VS, VMSG } = await import('../../src/versus/rules.js');
const { SET } = await import('../../src/versus/set.js');
const { createRace, createFind } = await import('../../src/versus/client.js');

/* ---- Cloudflare: objects by name, asleep after ten quiet seconds, their storage and sockets outliving it ---- */
const W = { objs: new Map(), faults: [], up: true, writes: 0 };
let story = null; const tell = s => { if (story) story.push((T.now - story.t0).toFixed(0).padStart(7) + '  ' + s); };
class End {   // the server's end of a socket
  constructor() { this.att = null; this.open = true; this.peer = null; this.ping = null; this.early = []; }   // early: said before the phone was on the other end, and kept for it
  join(p) { this.peer = p; for (const f of this.early) f(); this.early = []; }
  serializeAttachment(a) { this.att = JSON.stringify(a); } deserializeAttachment() { return this.att === null ? null : JSON.parse(this.att); }
  send(d) { if (!this.open) throw new Error('closed'); if (story && typeof d === 'string' && d !== 'pong') tell('   room to ' + (this.peer ? this.peer.phone.name : '?') + ' ' + d.slice(0, 150)); const f = () => this.peer.fromServer(typeof d === 'string' ? d : d.slice().buffer); if (this.peer) f(); else this.early.push(f); }
  close(code, why) { if (!this.open) return; if (KNOWN === 'turn' && why === 'again') code = 4001; this.open = false; const f = () => this.peer.closedByServer(code, why); if (this.peer) f(); else this.early.push(f); }
}
globalThis.WebSocketPair = class { constructor() { this[0] = {}; this[1] = new End(); this[0].end = this[1]; } };
function object(name) {
  let o = W.objs.get(name); if (o) return o;
  o = { name, inst: null, socks: new Set(), store: new Map(), alarm: null, last: 0, timers: 0, db: null, born: 0 };
  o.ctx = {
    setWebSocketAutoResponse() {}, getWebSocketAutoResponseTimestamp: ws => (ws.ping ? new Date(ws.ping) : null),
    acceptWebSocket: ws => { o.socks.add(ws); ws.obj = o; }, getWebSockets: () => [...o.socks], waitUntil: p => { p.catch(e => W.faults.push(e)); },
    storage: { get: async k => (o.store.has(k) ? JSON.parse(o.store.get(k)) : undefined), put: async (k, v) => { W.writes++; o.store.set(k, JSON.stringify(v)); }, setAlarm: async t => { W.writes++; o.alarm = t; ring(o, t); }, deleteAlarm: async () => { o.alarm = null; }, deleteAll: async () => { o.store.clear(); },
      sql: { exec: (q, ...p) => { o.db = o.db || new DatabaseSync(':memory:'); const s = o.db.prepare(q), rows = /^\s*SELECT/i.test(q) ? s.all(...p) : (s.run(...p), []); return { toArray: () => rows, one: () => rows[0] }; } } } };
  W.objs.set(name, o); return o;
}
const ring = (o, t) => at(t, () => { if (o.alarm !== t) return undefined; o.alarm = null; tell('the alarm of ' + o.name.slice(0, 9)); return call(o, i => i.alarm()); });
/* into an object: woken if it slept. Its timers are its own, and die with it */
async function call(o, f) {
  if (!o.inst || (T.now - o.last > 10000 && o.inst.timers <= 0)) { if (o.inst) { T.dead.add(o.inst); tell(o.name.slice(0, 9) + ' had slept'); } o.inst = new Races(o.ctx, env); o.inst.timers = 0; o.born++; }
  const was = T.owner; T.owner = o.inst; o.last = T.now;
  let r; try { r = await f(o.inst); } catch (e) { W.faults.push(e); tell('THROWN in the room: ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); }
  await flush(); T.owner = was; return r;
}
const env = { RACES: { idFromName: n => n, get: n => ({ fetch: q => call(object(n), i => i.fetch(q)), admit: c => call(object(n), i => i.admit(c)), release: (c, s) => call(object(n), i => i.release(c, s)) }) } };
/* a deploy: every object and every socket gone at once, and nothing answers for a moment */
function restart(ms) { tell('THE ROOM RESTARTED, down ' + ms.toFixed(0) + ' ms'); W.up = false; for (const o of W.objs.values()) { if (o.inst) T.dead.add(o.inst); o.inst = null; for (const s of o.socks) { s.open = false; if (s.peer) s.peer.closedByServer(1006, ''); } o.socks.clear(); } at(T.now + ms, () => { W.up = true; }); }

/* ---- a phone's network: slow by d ms each way and more by j at random, in order. out: no network till then; hold: what is sent up or down waits till then; and a socket may go silent for ever (frozen) ---- */
function network(d, j) { return { d, j, out: 0, holdUp: 0, holdDown: 0, socks: new Set() }; }
class Sock {   // the phone's end
  constructor(url) {
    this.phone = T.owner; this.net = this.phone.net; this.readyState = 0; this.end = null; this.up = []; this.down = []; this.frozen = false; this.url = url; const N = this.net; N.socks.add(this); this.lag = N.lagNext || 0; N.lagNext = 0;
    const go = async () => {
      if (this.readyState !== 0) return; if (this.frozen) return; if (T.now < N.out || !W.up) { this.gone(1006); return; }
      const u = new URL(url), q = { headers: { get: k => (k === 'Upgrade' ? 'websocket' : k === 'Origin' ? 'https://driftfever.com' : null) } }, r = await races(q, env, u, true); await flush();
      if (!r || !r.webSocket) { this.gone(1006); return; } this.end = r.webSocket.end;
      this.later('down', () => { if (this.readyState !== 0) return; this.readyState = 1; this.run(() => this.onopen && this.onopen({})); });
      this.end.join(this);
    };
    at(T.now + 3 * this.trip(), go);   // the phone calls out: a name, a greeting, a key
  }
  trip() { return this.net.d + rnd() * this.net.j; }
  run(f) { const p = this.phone; if (p.asleep) { p.held.push(() => this.run(f)); return undefined; } const was = T.owner; T.owner = p; try { return f(); } catch (e) { W.faults.push(e); tell('THROWN on ' + p.name + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); return undefined; } finally { T.owner = was; } }
later(way, f) {   // one after another, whatever the network does to them, as a socket has it
    const Q = this[way]; Q.push({ f, at: T.now + this.trip() + (way === 'up' ? this.lag : 0) }); if (Q.length === 1) at(Q[0].at, () => this.pump(way)); }
  async pump(way) {
    const Q = this[way], N = this.net;
    while (Q.length) {
      if (this.frozen) { Q.length = 0; return; }
      const h = way === 'up' ? N.holdUp : N.holdDown;
      if (h > T.now) { at(h + this.trip() + (chance(0.5) ? rnd() * Math.min(6000, h - T.now) : 0), () => this.pump(way)); return; }   // an old socket tries again less and less often, so it may come back later than the network does; a new one does not wait
      if (Q[0].at > T.now) { at(Q[0].at, () => this.pump(way)); return; }
      const e = Q[0]; await e.f(); Q.shift();
    }
  }
  send(d) { if (this.readyState !== 1) throw new Error('not open'); const e = this.end; if (KNOWN === 'turn' && typeof d === 'string') d = d.replace(/"turn":\d+/, '"turn":0'); if (this.frozen) return; this.later('up', () => { if (!e.open || !e.obj) return undefined; if (d === 'ping') { e.ping = T.now; this.fromServer('pong'); return undefined; } this.phone.heardAt.push(T.now); return call(e.obj, i => i.webSocketMessage(e, typeof d === 'string' ? d : d.slice().buffer)); }); }
  fromServer(d) { this.later('down', () => { if (this.readyState === 1 || this.readyState === 0) { if (this.readyState === 0) { this.readyState = 1; this.run(() => this.onopen && this.onopen({})); } this.run(() => this.onmessage && this.onmessage({ data: d })); } }); }
  closedByServer(code, why) { const e = this.end; this.later('down', () => { this.gone(code, why); if (e && e.obj) { e.obj.socks.delete(e); } }); }
  gone(code, why) { if (this.readyState === 3) return; this.readyState = 3; this.net.socks.delete(this); this.run(() => this.onclose && this.onclose({ code, reason: why || '' })); }
  close(code) { if (this.readyState >= 2) return; const e = this.end, N = this.net; this.readyState = 2; const f = () => { if (e && e.open) { e.open = false; e.obj.socks.delete(e); call(e.obj, i => i.webSocketClose(e, code || 1005)); } }; if (this.frozen || T.now < N.out) at(T.now + between(20000, 90000), f); else this.later('up', f); at(T.now + 20, () => { this.readyState = 3; N.socks.delete(this); this.run(() => this.onclose && this.onclose({ code: code || 1005 })); }); }
  /* the line torn: the phone knows at once, or never; the room at once, or after a while */
  tear(known, ms) { const e = this.end; if (e && e.open) at(T.now + ms, () => { if (!e.open) return undefined; e.open = false; e.obj.socks.delete(e); return call(e.obj, i => i.webSocketClose(e, 1006)); }); if (known) this.gone(1006); else this.frozen = true; }
}

/* ---- a phone, driven as versus/mode.js drives it ---- */
let made = 0;
function phone(name, o) {
  const P = { name, net: o.net, asleep: false, held: [], timers: 0, key: ((name === 'host' ? 'h' : 'g') + (++made).toString(36)).padEnd(24, 'q').slice(0, 24), code: o.code, as: o.as, base: between(0, 1e6), wall: between(-5000, 5000), begun: 0, drove: [], run: null, token: null, willing: 0, gone: false, log: [], verdicts: [], page: 0, hidden: false, heardAt: [], f: 40000, out: [], again: null, asked: -1, track: -1, builtAt: 0, stuck: 0, wasOver: false, reason: null, chose: [], tracks: {}, told: null };
  P.now = () => T.now - P.base; P.t1 = T.now;
  P.open = () => {
    P.page++; P.begun = 0; P.run = null;
    let mine = null; P.as_(() => { mine = P.r = createRace({ origin: 'https://driftfever.com', code: P.code, as: P.as, key: P.key, look: [0, 0, 0, 0, 0], token: P.token, track: P.page === 1 ? o.pick : undefined, WebSocket: Sock, now: P.now, wall: () => Math.floor(T.now + P.wall), on: e => { if (P.r === mine || !mine) P.heard(e); }, fault: e => W.faults.push(e) }); P.r.start(); });
    if (!P.ticking) { P.ticking = true; tick(); }
  };
  P.as_ = f => { const was = T.owner; T.owner = P; try { return f(); } catch (e) { W.faults.push(e); tell('THROWN on ' + name + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' ')); return undefined; } finally { T.owner = was; } };
  P.heard = e => {
    const R = P.r.S; tell(name + ' hears ' + e.type + ' ' + JSON.stringify({ why: e.why, me: e.me, back: e.back, state: e.state, i: e.i, here: e.here, ms: e.ms }));
    if (e.type === 'hi') { P.token = R.token; P.seat = R.seat; if (!e.back && R.start && !R.verdict) { P.reason = 'reloaded'; P.r.leave(); P.gone = true; return; } if (R.verdict) note(); }
    if (e.type === 'go' && story) tell('   ' + name + '\'s clock is ' + (R.clock.off - (1 * P.base)).toFixed(0) + ' ms out, by a round trip of ' + R.clock.rtt.toFixed(0) + ', ' + R.clock.samples + ' asked');
    if (e.type === 'off') { P.begun = 0; P.run = null; }
    if (e.type === 'again') P.told = R.after;
    if (e.type === 'next') { if (P.told !== null && P.told !== R.track) P.astray = 'told the next race was on ' + P.told + ', and it was on ' + R.track; P.told = null; P.begun = 0; P.run = null; P.f = o.time(); P.again = null; }
    if (e.type === 'verdict' || e.type === 'home') note();
    if (e.type === 'no') { P.reason = e.why; if (e.why === 'moved' || e.why === 'playing' || e.why === 'full' || e.why === 'gone' || e.why === 'busy' || e.why === 'over') P.gone = true; }
    if (e.type === 'end') { P.reason = e.why; P.gone = true; }
    if (e.type === 'state' && e.state === 'lost') { P.reason = 'lost'; P.gone = true; }
  };
  const note = () => { const R = P.r.S, v = R.verdict; if (!v) return; const old = P.verdicts.find(x => x.n === v.n); if (old) { if (old.win !== v.win) P.changed = [old, v]; Object.assign(old, { ...v, ms: v.ms.slice() }); } else { P.verdicts.push({ ...v, ms: v.ms.slice(), at: T.now }); if (o.after) o.after(P, v); } };
  const tick = () => { if (P.gone && !P.r) return; at(T.now + (P.run && !P.run.home ? 250 : 200), () => { if (!P.asleep && !P.gone) P.as_(frame); if (!P.closed) tick(); }); };
  function frame() {
    const r = P.r, R = r.S, t = P.now();
    if (R.state === 'in' && R.seat >= 0 && P.track !== R.track + ':' + R.n) { P.track = R.track + ':' + R.n; P.builtAt = T.now + between(300, 2500); }
    if (R.state === 'in' && R.ready !== R.n && !R.start && !R.over && T.now >= P.willing && T.now >= P.builtAt && !P.hidden) r.ready();
    const c = r.clock(t);
    if (c !== null && c > -4200 && !R.verdict && R.start !== P.begun && R.state !== 'over') { P.begun = R.start; if (P.drove.includes(R.start)) P.twice = true; P.drove.push(R.start); P.tracks[R.start] = R.track; P.run = { start: R.start, n: R.n, track: R.track, lost: 0, home: null, f: P.f, was: c }; tell(name + ' on the grid, ' + (-c).toFixed(0) + ' ms to go'); }
    const U = P.run; if (!U || U.home !== null || c === null || U.start !== R.start) return;
    if (c > 0) {
      const step = c - Math.max(0, U.was); if (step > 600) U.lost += step - 300;   // what a page asleep did not drive (tune.js VERSUS.CATCH_UP)
      const M = SET[U.track].metres, d = Math.min(M + 30, M * (c - U.lost) / U.f), home = U.f + U.lost;
      if (c >= home) { U.home = home; U.true = R.start ? T.now - (c - home) - R.start : null; P.line = P.line || {}; P.line[U.n] = { claim: home, true: U.true }; P.lineStart = P.lineStart || {}; P.lineStart[U.n] = R.start; r.finish(home); tell(name + ' over the line at ' + home.toFixed(1) + ' (really ' + U.true.toFixed(1) + ')'); }
      else r.pose({ x: 0, z: d, yaw: 0, vx: 0, vz: 30, dist: Math.max(0, d), slip: 0, steer: 0, flags: 0 }, t);
    }
    U.was = c;
  }
  /* the mishaps */
  P.sleep = (ms, say) => { if (P.asleep || P.gone) return; tell(name + ' puts the page away for ' + ms.toFixed(0) + ' ms' + (say ? '' : ', without a word')); P.hidden = true; P.out.push([T.now, T.now + ms]); if (say) P.as_(() => P.r.hide()); at(T.now + (say ? 30 : 0), () => { P.asleep = true; }); at(T.now + ms, () => { P.asleep = false; P.hidden = false; const h = P.held; P.held = []; for (const f of h) f(); P.as_(() => { P.r.show(); P.r.nudge(); }); tell(name + ' looks again'); }); };
  P.stall = (ms, way) => { tell(name + ': the line stalls ' + way + ' for ' + ms.toFixed(0) + ' ms'); P.out.push([T.now, T.now + ms]); if (way !== 'down') P.net.holdUp = Math.max(P.net.holdUp, T.now + ms); if (way !== 'up') P.net.holdDown = Math.max(P.net.holdDown, T.now + ms); };
  P.cut = (ms, known, seen) => { tell(name + ': the network gone for ' + ms.toFixed(0) + ' ms, the phone ' + (known ? 'knows' : 'does not know') + ', the room hears after ' + seen.toFixed(0)); P.out.push([T.now, T.now + ms]); P.net.out = T.now + ms; for (const s of [...P.net.socks]) s.tear(known, seen); at(T.now + ms, () => { if (!P.asleep && !P.gone && chance(0.7)) P.as_(() => P.r.nudge()); }); };
  P.silent = () => { tell(name + ' changes network: the old line silent for ever'); P.out.push([T.now, T.now + 3200]); for (const s of [...P.net.socks]) s.tear(false, between(15000, 90000)); };
  P.choose = i => { if (P.gone || P.asleep || P.begun) return; if (P.as_(() => P.r.choose(i))) { P.chose.push([T.now, i]); tell(name + ' chooses track ' + i); } };
  P.leave = () => { if (P.gone) return; tell(name + ' leaves'); P.as_(() => P.r.leave()); P.gone = true; P.left = true; };
  P.reload = () => { if (P.gone) return; tell(name + ' loads the page again'); P.reloaded = (P.reloaded || 0) + 1; const n = P.reloaded; P.as_(() => P.r.drop()); P.run = null; P.begun = 0; P.hidden = true; at(T.now + between(1500, 5000), () => { if (n !== P.reloaded || P.gone) return; P.hidden = false; P.open(); }); };
  return P;
}

/* ---- run the world until f() or a time ---- */
async function until(f, ms) {
  const end = T.now + ms;
  while (T.heap.length) {
    if (f && f()) return true;
    if (T.heap[0].at > end) break;
    const e = pop(); if (e.off) continue; T.now = Math.max(T.now, e.at);
    const o = e.owner;
    if (o && T.dead.has(o)) continue;
    if (o && o.asleep) { if (!e.every) { o.held.push(() => o.as_(e.f)); } else { e.at = T.now + e.every; push(e); } continue; }
    if (e.every) { e.at = T.now + e.every; push(e); } else { e.ran = true; if (o && o.timers !== undefined) o.timers--; }
    if (o && o.as_) o.as_(e.f);
    else if (o && o.ctx) { const was = T.owner; T.owner = o; try { const r = e.f(); if (r && r.then) await r; } catch (x) { W.faults.push(x); tell('THROWN in a timer: ' + (x.stack || x).toString().split('\n').slice(0, 3).join(' ')); } await flush(); T.owner = was; }
    else { const r = e.f(); if (r && r.then) await r; }
  }
  if (f && f()) return true;
  T.now = Math.max(T.now, end); return f ? !!f() : true;
}

/* ---- one race, or a few, with its own luck ---- */
const covered = (P, from, to) => P.out.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, to) - Math.max(a, from)), 0);
async function one(n, luck) {
  seed(SEED * 100003 + n); T.now += 1000; T.heap = []; T.dead = new Set(); W.objs = new Map(); W.faults = []; W.up = true; W.writes = 0;
  if (ONE !== null) { story = []; story.t0 = T.now; }
  const bad = [], fault = (k, s) => bad.push(k + ' ' + s), kind = chance(0.25) ? 'match' : 'friend', slow = chance(0.15), net = () => network(slow ? between(150, 450) : between(5, 90), slow ? between(20, 300) : between(1, 60));
  const code = Array.from({ length: 10 }, () => pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'])).join(''), close = chance(0.6), base = between(34500, 60000), time = who => () => base + (who ? (close ? between(-400, 400) : between(-6000, 6000)) : 0);
  const rematches = chance(0.3) ? 1 + Math.floor(rnd() * 2) : 0, wants = { host: chance(0.9), guest: chance(0.9) };
  const after = (P, v) => { if (v.n < rematches && wants[P.name]) at(T.now + between(300, 6000), () => { if (!P.gone) P.as_(() => { if (P.r.S.verdict) P.r.again(chance(0.5) ? Math.floor(rnd() * SET.length) : undefined); }); }); else at(T.now + between(3000, 9000), () => P.leave()); };
  const first = chance(0.6) || kind === 'match' ? Math.floor(rnd() * SET.length) : undefined;   // the track asked for
  const A = phone('host', { net: net(), as: kind === 'match' ? 'match' : 'host', code, time: time(0), after, pick: first }), B = phone('guest', { net: net(), as: kind === 'match' ? 'match' : 'guest', code, time: time(1), after, pick: kind === 'match' ? first : undefined });
  if (kind === 'friend' && chance(0.5)) for (let k = 1 + Math.floor(rnd() * 5); k; k--) at(T.now + between(0, 14000), () => A.choose(Math.floor(rnd() * SET.length)));   // and a host who cannot decide
  A.f = time(0)(); B.f = time(1)(); B.willing = T.now + (kind === 'match' ? 0 : between(2500, 9000));
  A.open(); await until(null, kind === 'match' ? between(0, 300) : between(1500, 6000)); if (kind === 'friend') await until(() => A.r.S.seat >= 0 || A.gone, 60000); if (A.gone) B.gone = true; else B.open();
  /* the mishaps: some at any time, most near a moment that matters */
  const mishap = P => { const k = rnd(); if (k < 0.24) P.stall(between(100, 6500), pick(['up', 'down', 'both'])); else if (k < 0.5) P.cut(between(50, chance(0.15) ? 14000 : 6500), chance(0.6), chance(0.5) ? between(0, 300) : between(1000, 60000)); else if (k < 0.72) P.sleep(between(60, chance(0.15) ? 14000 : 5000), chance(0.8)); else if (k < 0.82) P.silent(); else if (k < 0.87) { const ms = between(200, 6000); A.out.push([T.now, T.now + ms + 1500]); B.out.push([T.now, T.now + ms + 1500]); W.cut = T.now; restart(ms); } else if (k < 0.92) P.reload(); else if (k < 0.96) P.leave(); else P.stall(between(100, 900), 'both'); };
  if (luck) {
    const N = 1 + Math.floor(rnd() * 4), seen = new Set();
    for (let k = 0; k < N; k++) {
      const P = pick([A, B]), when = pick(['any', 'grid', 'line', 'line', 'line', 'verdict', 'early']), d = when === 'any' ? between(0, 60000) : between(-2500, 2500);
      if (when === 'any') { at(T.now + d, () => mishap(P)); continue; }
      const watch = () => { const S = A.r.S, s = S.start; let m = null; if (when === 'early') m = T.now + between(0, 8000); else if (s && when === 'grid') m = s - between(0, 5000); else if (s && when === 'line') m = s + Math.min(A.f, B.f) + d; else if (when === 'verdict' && A.verdicts.length) m = T.now + between(0, 4000); if (m !== null && !seen.has(k)) { seen.add(k); at(Math.max(T.now, m), () => mishap(P)); } else if (!seen.has(k) && T.now < A.t0 + 200000) at(T.now + 200, watch); };
      A.t0 = T.now; watch();
    }
  }
  const over = () => (A.gone || A.closed) && (B.gone || B.closed);
  await until(over, 420000);
  /* 4: nobody left standing */
  for (const P of [A, B]) if (!P.gone) { const R = P.r.S, Q = P === A ? B : A; if (Q.gone && !R.start && !R.verdict && !(R.seats[1 - R.seat] && R.seats[1 - R.seat].here)) continue; /* alone, and told so: the race is kept for a friend */ fault('4', P.name + ' still there after seven minutes: ' + JSON.stringify({ state: R.state, seat: R.seat, start: !!R.start, verdict: R.verdict && R.verdict.win, over: R.over, ready: R.ready, n: R.n, other: R.seats[1 - R.seat] })); }
  for (const P of [A, B]) { P.gone = true; P.closed = true; if (P.r) P.as_(() => P.r.drop()); }
  const started = [...new Set([...A.drove, ...B.drove])];
  /* what the two were told */
  for (const v of A.verdicts) {
    const w = B.verdicts.find(x => x.n === v.n); if (w && w.win !== v.win) fault('2', 'told apart: ' + v.win + ' and ' + w.win);
    judge(v);
  }
  for (const v of B.verdicts) if (!A.verdicts.some(x => x.n === v.n)) judge(v);
  function judge(v) {
    const [X, Y] = A.seat === 1 || B.seat === 0 ? [B, A] : [A, B], a = X.line && X.line[v.n], b = Y.line && Y.line[v.n];   // by seat: two strangers sit down in the order they come
    if (v.why !== 'line' && v.win !== -2) { /* a walkover: the other must have been gone, by its own will or for long */ const P = v.win === 0 ? Y : X; let most = 0; P.heardAt.filter(h => h < v.at).concat(v.at).reduce((a, b) => { most = Math.max(most, b - a); return b; }); if (!P.left && P.reason !== 'reloaded' && !P.reloaded && most < VS.KEEP_MS - 800) fault('3', 'a walkover against ' + P.name + ', whom the room had never missed for more than ' + most.toFixed(0) + ' ms'); return; }
    if (v.win === -2) { if (!W.cut && !A.left && !B.left && !A.reloaded && !B.reloaded && Math.max(covered(A, 0, 9e15), covered(B, 0, 9e15)) < VS.KEEP_MS - 1500) fault('3', 'called off for nothing'); return; }
    if (!a || !b) return;
    const first = a.true < b.true ? 0 : 1, by = Math.abs(a.true - b.true), slack = 12 + Math.max(A.net.j, B.net.j) / 2 + 6;   // half the difference of a round trip's two halves: what two clocks can be wrong by
    const P = first ? Y : X, t = Math.min(a.true, b.true), s = P.lineStart[v.n];
    if (v.win !== first && v.win !== -1 && by > slack && !(P.left && v.ms[P.seat] === null)) { let away = 0, was = s + t - 2000; for (const h of P.heardAt.filter(h => h >= s + t - 2000 && h <= s + t + 15000).concat(s + t + 15000)) { if (h - was > 400 && was < s + Math.max(a.true, b.true) + 1500) away = Math.max(away, h - was); was = h; } (away <= 6500 ? fault : note)('3', P.name + ' was first by ' + by.toFixed(1) + ' ms and lost (the room heard nothing of it for ' + away.toFixed(0) + ' ms at the line; clocks ' + slack.toFixed(0) + ')'); }
  }
  function note(k, s) { tell('(allowed) ' + s); tally.lateLost++; }
  /* the track */
  for (const s of Object.keys(A.tracks)) if (B.tracks[s] !== undefined && B.tracks[s] !== A.tracks[s]) fault('6', 'one drove track ' + A.tracks[s] + ' and the other ' + B.tracks[s]);
  if (A.astray || B.astray) fault('6', A.astray || B.astray);
  if (A.drove.length && A.page === 1 && !luck) { const go = A.drove[0] - (kind === 'match' ? VS.LEAD : VS.LEAD_FIRST), near = A.chose.filter(([t]) => Math.abs(t - go) < 1500).length, last = A.chose.filter(([t]) => t < go).pop(), want = last ? last[1] : first; if (!near && want !== undefined && A.tracks[A.drove[0]] !== want) fault('6', 'track ' + want + ' was chosen, and they raced on ' + A.tracks[A.drove[0]]); else if (!near && want !== undefined) tally.chosen++; }
  if (A.changed || B.changed) fault('2', 'the verdict changed: ' + JSON.stringify(A.changed || B.changed));
  if (A.twice || B.twice) fault('5', 'a start driven twice');
  if (!luck && !A.verdicts.length) fault('4', 'no mishap and no verdict');
  if (W.faults.length) fault('1', (W.faults[0].stack || W.faults[0]).toString().split('\n').slice(0, 4).join(' | '));
  /* 7: and then nothing */
  const writes = W.writes; await until(null, VS.LIFE_MS + 3600000);
  const o = W.objs.get('race-' + code), f = W.objs.get('find');
  if (o && (o.store.size || o.alarm)) fault('7', 'left behind: ' + JSON.stringify({ store: [...o.store.values()].map(x => x.slice(0, 200)), alarm: o.alarm }));
  if (f && f.db && f.db.prepare('SELECT COUNT(*) AS n FROM open WHERE until > ?').get(T.now).n) fault('7', 'a place still held');
  if (writes > 40 + 30 * (rematches + 1)) fault('7', writes + ' rows written');
  tally.writes += writes; tally.starts += started.length; tally.verdicts += A.verdicts.length; tally.races++;
  if (f && f.db) f.db.close();
  return bad;
}
const tally = { races: 0, starts: 0, verdicts: 0, writes: 0, lateLost: 0, chosen: 0 };

/* ---- the waits at their full length ---- */
const fresh = () => { T.now += 1000; T.heap = []; T.dead = new Set(); W.objs = new Map(); W.faults = []; W.up = true; W.writes = 0; W.cut = null; };
const empty = code => { const o = W.objs.get('race-' + code), f = W.objs.get('find'); return (!o || (!o.store.size && !o.alarm)) && !f.db.prepare('SELECT COUNT(*) AS n FROM open WHERE until > ?').get(T.now).n; };
const MIN = 60000, CODE = 'ABCDEFGHJK', slowly = { net: () => network(30, 10), time: () => 40000 };
/* a phone whose new socket's greeting is held up on the way, so that it gives up on it and opens another, and only then does the first arrive. Returns why it was thrown out, or null */
async function heldUp() {
  seed(5); fresh(); const A = phone('host', { net: slowly.net(), as: 'host', code: CODE, time: slowly.time }), B = phone('guest', { net: slowly.net(), as: 'guest', code: CODE, time: slowly.time });
  A.open(); await until(null, 2000); B.open(); await until(() => A.begun && B.begun, MIN); await until(null, 12000);
  B.net.lagNext = 4200; for (const s of [...B.net.socks]) s.tear(true, 200); await until(() => A.verdicts.length && (B.verdicts.length || B.gone), 3 * MIN);
  return B.gone ? B.reason : null;
}
/* a host who goes through the tracks and then loses the line for a minute, the page put away; the friend opens the link after half of it. seen: the track the friend is shown at first */
async function chosen(deploy) {
  seed(9); fresh(); const A = phone('host', { net: slowly.net(), as: 'host', code: CODE, time: slowly.time, pick: 1 }), B = phone('guest', { net: slowly.net(), as: 'guest', code: CODE, time: slowly.time });
  A.open(); await until(null, 3000); A.choose(3); await until(null, 400); A.choose(4); await until(null, 600);
  A.sleep(MIN, true); await until(null, 100); A.net.out = T.now + MIN; for (const s of [...A.net.socks]) s.tear(true, 200); await until(null, 20000); if (deploy) restart(1000); await until(null, 10000);
  B.open(); await until(() => B.r.S.seat === 1, MIN); const seen = B.r.S.track; await until(() => A.begun && B.begun, 3 * MIN);
  return { seen, drove: [A, B].map(p => p.tracks[p.begun]) };
}
async function waits() {
  const say = (ok, s) => { console.log((ok && !W.faults.length ? 'ok   ' : 'FAIL ') + s + (W.faults.length ? ': ' + W.faults[0] : '')); if (!ok || W.faults.length) failed++; };
  const host = (o) => phone('host', { net: slowly.net(), as: 'host', code: CODE, time: slowly.time, ...o }), guest = o => phone('guest', { net: slowly.net(), as: 'guest', code: CODE, time: slowly.time, ...o });
  say(await heldUp() === null, 'a greeting held up and overtaken by the next one of the same page: the seat stays, and the race goes on');
  { fresh(); const A = host(); A.open(); await until(() => A.gone, 3 * 3600000); say(A.gone && A.reason === 'nobody' && Math.abs(T.now - A.t1 - VS.LIFE_MS) < 5000, 'a host who waits on the screen is told after ' + ((T.now - A.t1) / MIN).toFixed(0) + ' minutes that nobody came'); await until(null, MIN); say(empty(CODE), 'and nothing is left'); }
  { fresh(); const A = host(); A.open(); await until(null, 5000); for (const s of [...A.net.socks]) s.tear(true, 100); A.gone = true; A.closed = true; A.r.link.stop(); const from = T.now; await until(() => empty(CODE), 3 * 3600000); say(T.now - from < 65 * MIN, 'a host gone for good: the race is cleared after ' + ((T.now - from) / MIN).toFixed(0) + ' minutes'); }
  { fresh(); const A = host(), B = guest(); A.open(); await until(null, 5000); A.sleep(25 * MIN, true); await until(null, 27 * MIN); const here = A.r.S.state === 'in'; A.sleep(25 * MIN, true); await until(null, 20 * MIN); B.open(); await until(() => B.r.S.seat === 1, MIN); const seen = B.r.S.seats[0] && B.r.S.seats[0].here === false; await until(() => A.begun && B.begun, 20 * MIN); say(here && seen && A.begun > 0 && A.begun === B.begun, 'a host away twenty five minutes twice over, the friend there in between: told the host is on the way, and raced when they are both back'); A.leave(); B.leave(); await until(null, 40 * MIN); say(empty(CODE), 'and nothing is left'); }
  { const r = await chosen(); say(r.seen === 4 && r.drove.every(t => t === 4), 'a host who chooses, and whose line goes: the friend who opens the link meanwhile, the room asleep since, sees that track (' + r.seen + '), and they race on it (' + r.drove.join(' and ') + ')'); }
  { const r = await chosen(true); say(r.drove.every(t => t === 4), 'and with the room restarted in between, they race on it (' + r.drove.join(' and ') + ')'); }
  { fresh(); const A = phone('host', { net: slowly.net(), as: 'match', code: CODE, time: slowly.time }); A.open(); await until(() => A.gone, 5 * MIN); say(A.reason === 'noshow' && T.now - A.t1 < VS.MEET_MS + 2000, 'a stranger who never comes: over after ' + ((T.now - A.t1) / 1000).toFixed(0) + ' s'); }
  { fresh(); const A = host(), B = guest(); A.open(); await until(null, 2000); B.open(); await until(() => A.verdicts.length && B.verdicts.length, 3 * MIN); await until(null, 3000); const from = T.now; A.as_(() => A.r.again()); await until(() => A.gone, 10 * MIN); say(A.reason === 'nobody' && Math.abs(T.now - from - VS.AGAIN_MS) < 8000, 'a rematch nobody takes: over after ' + ((T.now - from) / 1000).toFixed(0) + ' s'); await until(null, MIN); say(empty(CODE), 'and nothing is left'); }
  { fresh(); const A = host(), B = guest(); A.open(); await until(null, 2000); B.open(); await until(() => A.verdicts.length && B.verdicts.length, 3 * MIN); await until(null, 1000); A.as_(() => A.r.again()); B.as_(() => B.r.again()); await until(() => A.r.S.n === 1, 5000); B.willing = 9e15; await until(() => A.gone, 5 * MIN); say(A.reason === 'noshow', 'one who asks for another and is never ready: the other is told after ' + VS.MEET_MS / 1000 + ' s (' + A.reason + ')'); }
}

/* ---- the crowd at the place people are found ---- */
async function crowd(n) {
  seed(SEED * 7 + n); fresh();
  const bad = [], N = 2 + Math.floor(rnd() * 14), P = [], codes = new Map();
  const add = i => {
    const p = { name: 'p' + i, pick: Math.floor(rnd() * SET.length), net: network(between(5, 120), between(1, 80)), asleep: false, held: [], timers: 0, heardAt: [], offer: null, matched: null, gone: false, busyT: 0, log: [], i }; P.push(p);
    p.as_ = f => { const was = T.owner; T.owner = p; try { return f(); } catch (e) { W.faults.push(e); return undefined; } finally { T.owner = was; } };
    const base = between(0, 1e6);
    p.as_(() => { p.f = createFind({ origin: 'https://driftfever.com', key: ('k' + i).padEnd(24, 'q'), WebSocket: Sock, now: () => T.now - base, fault: e => W.faults.push(e), on: e => {
      if (e.type === 'offer') { p.offer = { ...e, till: T.now + 20000 }; tell(p.name + ' is offered ' + e.name); const kind = rnd(); if (!e.me && kind < 0.55) at(T.now + between(200, 9000), () => { if (p.offer && p.offer.id === e.id) p.as_(() => p.f.yes(e.id)); }); else if (!e.me && kind < 0.7) at(T.now + between(200, 9000), () => { if (p.offer && p.offer.id === e.id) { p.as_(() => p.f.no(e.id)); p.offer = null; p.tired = T.now; if (chance(0.5)) { p.as_(() => p.f.look()); p.tired = 0; } } }); at(p.offer.till + 5, () => { if (p.offer && p.offer.id === e.id && T.now >= p.offer.till) { p.offer = null; p.tired = T.now; p.as_(() => p.f.later(e.id)); } }); }
      else if (e.type === 'no') p.offer = null;
      else if (e.type === 'match') { tell(p.name + ' is matched, ' + e.code); p.offer = null; p.matched = e.code; const l = codes.get(e.code) || []; l.push([p.name, T.now, e.name, e.track, p.pick]); codes.set(e.code, l); p.as_(() => p.f.stop()); at(T.now + between(20000, 60000), () => { p.matched = null; if (!p.gone) { p.as_(() => p.f.start()); if (chance(0.6)) seek(p); } }); }
      else if (e.type === 'call' && !p.seeking && chance(0.3)) at(T.now + between(300, 6000), () => { if (!p.matched && !p.gone) p.as_(() => p.f.yes(e.id)); });
    } }); p.f.start(); });
    at(T.now + between(100, 20000), () => { if (chance(0.7)) seek(p); });
  };
  const seek = p => { if (p.gone || p.matched) return; p.seeking = true; p.tired = 0; p.as_(() => p.f.seek(true, p.pick)); tell(p.name + ' looks for a race on ' + p.pick); at(T.now + between(8000, 90000), () => { if (!p.matched && !p.gone && chance(0.5)) { p.seeking = false; p.as_(() => p.f.seek(false)); p.offer = null; at(T.now + between(1000, 30000), () => seek(p)); } else if (!p.gone && !p.matched) { p.as_(() => p.f.again()); p.tired = 0; } }); };
  for (let i = 0; i < N; i++) at(T.now + between(0, 15000), () => add(i));
  for (let k = 0; k < N; k++) at(T.now + between(0, 150000), () => { const p = pick(P.filter(x => !x.gone)); if (!p) return; const r = rnd(); if (r < 0.3) { p.net.out = T.now + between(100, 8000); for (const s of [...p.net.socks]) s.tear(chance(0.5), between(0, 40000)); } else if (r < 0.5) p.net.holdUp = T.now + between(100, 4000); else if (r < 0.7) { p.gone = true; for (const s of [...p.net.socks]) s.tear(true, between(0, 60000)); p.f.stop(); } else if (r < 0.75) restart(between(200, 2000)); });
  /* two who are looking, free and in touch for a while are offered each other, unless one has turned the other down or let them go by; one who has just let somebody go by in a run (tired) is left alone till its end */
  let waited = 0; for (let t = 0; t < 180; t++) {
    await until(null, 1000);
    const free = P.filter(p => !p.gone && !p.matched && !p.tired && T.now > p.net.out && T.now > p.net.holdUp && [...p.net.socks].some(s => s.readyState === 1 && !s.frozen && s.end && s.end.open) && p.f.S.seeking && p.f.S.state === 'in' && !p.f.S.offer), names = new Set(free.map(p => p.f.S.name)), o = W.objs.get('find');
    const seen = o ? [...o.socks].map(s => s.deserializeAttachment()).filter(a => a && a.r === 'find' && a.said && a.seek && names.has(a.name) && !(a.with && T.now < a.until)) : [];
    const pairs = seen.some((a, i) => seen.some((b, j) => j > i && ![a.no, a.by].some(l => l.includes(b.who)) && ![b.no, b.by].some(l => l.includes(a.who)) && a.who !== b.who));
    waited = free.length >= 2 && pairs ? waited + 1 : 0; if (waited === 12) { bad.push('two were looking, free, for 12 s and were not offered each other'); tell('NOT OFFERED: ' + JSON.stringify(seen.map(a => [a.name, 'last ' + Math.round((T.now - a.at) / 1000) + ' s', a.no.length, a.by.length]))); }
    for (const p of P) if (!p.gone && p.f.S.offer && p.offer && T.now > p.offer.till + 3000) bad.push('an offer outlived its time');
  }
  for (const [c, l] of codes) { if (l.length > 2) bad.push('three were given one race'); else if (l.length === 1) alone++; else { if (l[0][0] === l[1][0]) bad.push('somebody was matched with themselves'); if (l[0][3] !== l[1][3]) bad.push('two were given different tracks'); else if (l[0][3] !== l[0][4] && l[0][3] !== l[1][4]) bad.push('the track was neither one\'s own'); met++; } }
  if (W.faults.length) bad.push((W.faults[0].stack || W.faults[0]).toString().split('\n').slice(0, 3).join(' | '));
  for (const p of P) p.f.stop();
  return bad;
}
let met = 0, alone = 0;

let failed = 0; const kinds = {};
async function many(n, f, what) {
  let wrong = 0; for (const k of Object.keys(kinds)) delete kinds[k];
  for (let i = 0; i < n; i++) { const b = await f(i); if (b.length) { wrong++; for (const x of b) { const k = x.replace(/[\d.]+/g, '#').slice(0, 70); (kinds[k] = kinds[k] || []).push([i, x]); } } }
  for (const [, l] of Object.entries(kinds).sort((a, b) => b[1].length - a[1].length)) if (what) console.log('FAIL ' + l.length + ' x  ' + l[0][1].slice(0, 420) + '   (' + what + ' ' + l.slice(0, 5).map(x => x[0]).join(', ') + ')');
  return wrong;
}
if (arg('--crowd', null) !== null) { story = []; story.t0 = T.now + 1000; const b = await crowd(+arg('--crowd', 0)); console.log(story.join('\n')); console.log(b.length ? 'FAIL ' + b.join('\n     ') : 'ok'); process.exit(b.length ? 1 : 0); }
if (ONE !== null) { const b = await one(+ONE, +ONE % 10 !== 0); console.log(story.join('\n')); console.log(b.length ? 'FAIL ' + b.join('\n     ') : 'ok'); process.exit(b.length ? 1 : 0); }
const wrong = await many(RACES_N, n => one(n, n % 10 !== 0), '--one'); failed += wrong;
console.log((wrong ? 'FAIL ' : 'ok   ') + tally.races + ' pairs, ' + tally.starts + ' starts, ' + tally.verdicts + ' verdicts, ' + (tally.writes / tally.races).toFixed(1) + ' rows a pair, ' + tally.lateLost + ' first home but unheard for more than 6.5 s there, ' + tally.chosen + ' with nothing in the way on the very track chosen, ' + wrong + ' wrong, in ' + ((realNow() - t0) / 1000).toFixed(0) + ' s');
await waits();
{ const w = await many(Math.ceil(RACES_N / 20), crowd, '--crowd'); failed += w; console.log((w ? 'FAIL ' : 'ok   ') + Math.ceil(RACES_N / 20) + ' crowds of 2 to 15 for three minutes each: ' + met + ' matches heard by both, ' + alone + ' by one alone (the other out of touch: that one is told after ' + VS.MEET_MS / 1000 + ' s), ' + w + ' wrong'); }
{ const was = VS.HOLD_GONE_MS; VS.HOLD_GONE_MS = 0; const w = await many(1500, n => one(n, true)); VS.HOLD_GONE_MS = was; if (!w) failed++; console.log((w ? 'ok   ' : 'FAIL ') + 'known answer: a room that does not wait for a phone that has gone quiet is caught, ' + w + ' in 1,500'); }
{ KNOWN = 'turn'; const w = await heldUp(); KNOWN = null; if (w !== 'moved') failed++; console.log((w === 'moved' ? 'ok   ' : 'FAIL ') + 'known answer: the room as it was took that greeting for another window, and is caught (' + w + ')'); }
{ const was = Races.prototype.webSocketClose; Races.prototype.webSocketClose = function (...a) { if (this.R) this.kept = this.R.track; return was.apply(this, a); }; const r = await chosen(); Races.prototype.webSocketClose = was; if (r.seen === 4) failed++; console.log((r.seen !== 4 ? 'ok   ' : 'FAIL ') + 'known answer: a room that does not write the choice down when the line goes shows the friend another track (' + r.seen + ' for 4), and is caught'); }
console.log(failed ? '\nFAIL ../versus/storm: ' + failed : '\nPASS ../versus/storm: ' + tally.races + ' pairs');
process.exit(failed ? 1 : 0);
