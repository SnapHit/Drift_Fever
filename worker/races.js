/* RACING ANOTHER PERSON: the rooms (crazygames/briefs/VERSUS.md, 24
   December 2026; the messages and the rules they decide by are
   crazygames/game/src/versus/rules.js, shared with the game). One
   Durable Object class, Races, SQLite backed, used two ways by name:

     'find'         one object: the pages that could hear that somebody
                    wants a race, those waiting for one, and the count of
                    races open. It pairs two people, or passes one's call
                    to the rest.
     'race-<CODE>'  one object a race: two seats, one clock, one verdict.
                    The code is 50 bits, made by the phone that asks for
                    the race or by 'find', and is the only way in.

   WHAT IS KEPT. While a race is open, one small record in its object's
   storage: the track, the start, and for each seat the generated name,
   the car's look, a random token that gives the seat back to the phone
   that holds it, and its finish. It is what lets a race outlive a deploy,
   which restarts every object. When the race is over, or nobody comes,
   an alarm deletes all of it. 'find' keeps the open races' codes and when
   each runs out, and how many were opened today. Nothing else about a
   person is read, stored or logged: the name is made from the hash of the
   24 random letters the browser made up, as on the leaderboards, and the
   letters are not kept.
   WHAT IS NOT. Who is ready, whose page is put away, when each phone was
   last heard: these change as fast as a phone cares to say so, and a row
   written each time would let one script spend the whole day's writes. So
   they live on the sockets (which outlast the object's sleep) and in
   memory, and a restart, which closes every socket, loses nothing by it.

   A RACE IS NEVER SIMULATED HERE. Places are relayed as they come; the
   room keeps the last of each in memory, to judge a finish by.

   Open only when the rooms are (ROOMS and the dashboard's ROOMS_OPEN,
   worker/index.js) and RACES_ON below is true. */
import { DurableObject } from 'cloudflare:workers';
import { VS, VMSG, decide, decodeFin, decodeSync, decodeVPose, encodeSync, follows, isCode, makeCode, readClaim, readHello, stillOpen } from '../crazygames/game/src/versus/rules.js';
import { SET } from '../crazygames/game/src/versus/set.js';
import { REACTIONS } from '../crazygames/game/src/live/protocol.js';
import { PLAYER } from '../crazygames/game/src/board/rules.js';
import { hash, nameOf } from './boards.js';

export const RACES_ON = true;   // the one line: false shuts racing people, whatever the dashboard says, and the game says nothing of it

const json = (body, status) => new Response(JSON.stringify(body), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const random = a => crypto.getRandomValues(a);
const hex = n => Array.from(random(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
const finder = env => env.RACES.get(env.RACES.idFromName('find'));

/* /live/race?code=CODE&as=host|match|guest and /live/find: a WebSocket each. open: whether the rooms are (worker/index.js) */
export async function races(request, env, url, open) {
  if (!RACES_ON || !open) return json({ ok: false, open: false }, 503);
  if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ ok: false, error: 'websocket only' }, 426);
  const from = request.headers.get('Origin'); let host = ''; try { host = new URL(from).host; } catch (e) { host = ''; }
  if (from !== null && host !== url.host) return json({ ok: false, error: 'refused' }, 403);   // a page of another site
  const inner = path => new Request('https://races' + path, { headers: { Upgrade: 'websocket' } });   // nothing of the visitor's own request goes in
  if (url.pathname === VS.FIND) return finder(env).fetch(inner('/find'));
  const code = url.searchParams.get('code'), as = url.searchParams.get('as');
  if (!isCode(code)) return json({ ok: false, error: 'code' }, 400);
  const makes = as === 'host' || as === 'match';
  /* only a phone asking for a race may open one, and only while there is room */
  const no = makes ? await finder(env).admit(code) : '', mode = no || (makes ? as : 'guest');
  return env.RACES.get(env.RACES.idFromName('race-' + code)).fetch(inner('/race?code=' + code + '&as=' + mode));
}

/* what the room knows of a seat's phone, in memory only. All on the room's clock, ms: seen: when anything last came from it; gone: since when it has been out of touch (its page put away, or no socket), 0 in touch; cut: out of touch because the room itself was restarted; on: when it last came into touch; from, to: its last silence; lag: how late its last place came; pose: its last place short of the line; page, turn: which page of the player's has the seat, socket or no, and which of that page's sockets */
const phone = () => ({ seen: 0, gone: 0, cut: false, on: 0, from: 0, to: 0, lag: 0, pose: null, page: '', turn: 0 });
const valid = t => Number.isInteger(t) && t >= 0 && t < SET.length;   // a track of the set
const LAST_MOMENT = 1500;   // ms before the start: from here on it is a race, and no longer a count that can be called off

export class Races extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.rate = new Map();        // per socket: what is left of its allowance, and the last reaction
    this.R = null; this.read = false; this.kept = null;   // the race's record, once read; kept: the track as it is written there
    this.P = [phone(), phone()];
    this.woke = 0;                // when this object came to life: with a race under way, after a restart
    this.timer = null; this.timerAt = 0; this.alarmAt = 0;
  }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now();
    if (url.pathname === '/find') return this.findIn(now);
    await this.load(now);
    const code = url.searchParams.get('code'), as = url.searchParams.get('as'), pair = new WebSocketPair(), server = pair[1];
    this.ctx.acceptWebSocket(server);
    const no = as === 'busy' || as === 'day' ? as : !this.R && as === 'guest' ? 'gone' : null;
    server.serializeAttachment({ r: 'race', seat: -1, as, code, at: now });
    if (!this.R && !no) this.wake(now + 20000);   // one who asks for a race and never says hello does not hold its place among the open ones
    if (no) this.refuse(server, no);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  refuse(ws, why) { const a = ws.deserializeAttachment(); this.send(ws, { t: 'no', why }); this.shut(ws, 4004, why); return this.never(a); }
  shut(ws, code, why) { const a = ws.deserializeAttachment(); try { ws.serializeAttachment({ ...a, r: 'shut' }); ws.close(code, why); } catch (e) { /* closed already */ } this.rate.delete(ws); }
  send(ws, m) { try { ws.send(m instanceof Uint8Array ? m : JSON.stringify(m)); } catch (e) { /* a closing socket */ } }

  /* every message, of either kind of object */
  async webSocketMessage(ws, msg) {
    const now = Date.now(), a = ws.deserializeAttachment();
    if (!a || a.r === 'shut') return undefined;
    let q = this.rate.get(ws);
    if (!q) { q = { t: now, left: VS.BURST, react: 0 }; this.rate.set(ws, q); }
    q.left = Math.min(VS.BURST, q.left + (now - q.t) / 1000 * VS.RATE) - 1; q.t = now;
    if (q.left < 0) return this.drop(ws, 4008, 'too fast', now);
    if (typeof msg === 'string') {
      if (msg.length > VS.HELLO_MAX) return this.drop(ws, 4009, 'too big', now);
      if (a.said) return undefined;   // one hello a socket; 'ping' never gets here
      const h = readHello(msg, PLAYER);
      if (!h) return undefined;
      if (h.v !== VS.TALK) return this.refuse(ws, 'old');
      const pid = await hash('player ' + h.key);
      if (a.r === 'find') return this.findHello(ws, pid, now);
      await this.load(now);
      return this.raceHello(ws, h, pid, Date.now());
    }
    if (msg.byteLength > VS.MSG_MAX) return this.drop(ws, 4009, 'too big', now);
    const b = new Uint8Array(msg);
    if (!b.length || !a.said) return undefined;
    if (a.r === 'find') return this.findSays(ws, a, b, now);
    await this.load(now);
    return this.raceSays(ws, a, b, now, q);
  }
  async drop(ws, code, why, now) { const a = ws.deserializeAttachment(); this.shut(ws, code, why); if (a.r === 'race') { await this.went(a, now); if (a.seat < 0) this.never(a); else this.away(a.seat, now); } else this.findGone(ws, a); }
  async webSocketClose(ws, code) {
    const now = Date.now(), a = ws.deserializeAttachment();
    this.rate.delete(ws);
    try { ws.serializeAttachment({ ...a, r: 'shut' }); ws.close(code === 1005 || code === 1006 || !code ? 1000 : code, 'bye'); } catch (e) { /* closed already */ }
    if (!a || a.r === 'shut') return undefined;
    if (a.r === 'find') return this.findGone(ws, a);
    await this.went(a, now);
    if (a.seat < 0) return this.never(a);
    if (this.choosing(a.seat) && this.R.track !== this.kept) this.save();   // the choice lived on the socket: written down once, as that goes, for a friend who opens the link meanwhile
    return this.away(a.seat, now);
  }
  async webSocketError(ws) { return this.webSocketClose(ws, 1006); }
  async alarm() { const now = Date.now(); this.alarmAt = 0; await this.load(now); if (this.R) return this.tick(now, true); for (const ws of this.ctx.getWebSockets()) { this.never(ws.deserializeAttachment()); this.shut(ws, 4000, 'silent'); } return undefined; }
  /* a socket that asked for a race and never had one: its place among the open ones is given back */
  never(a) { if (!this.R && a && a.r === 'race' && a.seat < 0 && (a.as === 'host' || a.as === 'match')) this.ctx.waitUntil(finder(this.env).release(a.code).catch(() => { /* it runs out by itself */ })); }

  /* ---- ONE RACE ---- */
  /* the record read, for a socket that has just gone (a: what it carried). An object woken by that very news finds no socket for the seat, and would have it gone long since and never tell the other (25 December 2026) */
  async went(a, now) { const woken = !this.read; await this.load(now); if (woken && this.R && a.seat >= 0) { Object.assign(this.P[a.seat], { gone: a.hid || 0, page: a.page || '', turn: a.turn || 0 }); if (valid(a.track) && this.choosing(a.seat)) this.R.track = a.track; } }
  async load(now) {
    if (this.read) return;
    this.R = (await this.ctx.storage.get('race')) || null; this.read = true; this.woke = now;
    const R = this.R;
    if (!R) return;
    this.kept = R.track;
    { const ws = this.sock(0), a = ws && ws.deserializeAttachment(); if (a && valid(a.track) && this.choosing(0)) R.track = a.track; }   // chosen since it was last written
    R.seats.forEach((s, i) => { const ws = this.sock(i), a = ws && ws.deserializeAttachment(); this.P[i].gone = a ? a.hid || 0 : Math.min(now, R.idle || now); this.P[i].page = a ? a.page : ''; this.P[i].turn = a ? a.turn || 0 : 0; });
    if (!R.start || R.over) return;
    /* woken with a race under way and a seat's socket gone: the room itself was restarted (a deploy), and not the player who left. A player alone in a race keeps the object awake, so nothing else ends here but two who had both gone */
    if (this.racing(now)) { let cut = false; R.seats.forEach((s, i) => { if (!this.sock(i) && !s.out && s.ms === null) { this.P[i].cut = true; cut = true; } }); if (cut) this.wake(now + VS.KEEP_CUT_MS + 500); }
    else { const i = R.seats.findIndex((s, k) => !this.here(k)); if (i >= 0) this.off(i, 'away', now); }
  }
  save() { this.kept = this.R.track; this.ctx.storage.put('race', this.R); }
  /* may seat i choose the track now? The host of a friend's race, until its first start is called */
  choosing(i) { const R = this.R; return !!R && i === 0 && R.kind === 'friend' && !R.n && !R.start && !R.over; }
  /* the slow clock, which outlives the object. Each setting is a row written, so an alarm that comes first is left to: it looks, and sets the next */
  wake(at) { if (this.alarmAt && this.alarmAt <= at) return; this.alarmAt = at; this.ctx.storage.setAlarm(at); }
  soon(at) { if (this.timer && this.timerAt <= at) return; clearTimeout(this.timer); this.timerAt = at; this.timer = setTimeout(() => { this.timer = null; if (this.R) this.tick(Date.now()); }, Math.max(0, at - Date.now()) + 5); }   // the quick one, only while a race is being decided
  sock(i) { for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.r === 'race' && a.said && a.seat === i) return ws; } return null; }
  note(i, more) { const ws = this.sock(i); if (ws) { try { ws.serializeAttachment({ ...ws.deserializeAttachment(), ...more }); } catch (e) { /* closing */ } } }
  isReady(i) { const ws = this.sock(i); return !!ws && !!ws.deserializeAttachment().ready; }
  tell(i, m) { const ws = this.sock(i); if (ws) this.send(ws, m); }
  all(m) { this.tell(0, m); this.tell(1, m); }
  here(i) { return !!this.R.seats[i] && !this.P[i].gone && !!this.sock(i); }
  nobody() { return !this.sock(0) && !this.sock(1); }
  metres() { return SET[this.R.track].metres; }
  /* a race on the road, from the last moment before its start until both are home */
  racing(now) { const R = this.R; return !!R.start && !R.over && now >= R.start - LAST_MOMENT; }
  /* what a phone is told of a seat: never its token */
  seat(i) { const s = this.R.seats[i]; return s ? { name: s.name, look: s.look, here: this.here(i), ready: this.isReady(i), again: !!s.again, ms: s.ms, out: s.out, left: !!s.left } : null; }

  /* something came from a seat's phone. A silence that ends here is remembered, for what comes now may have been said during it; one that follows close on another is the same spell of trouble */
  heard(i, now) { const p = this.P[i]; if (now - p.seen > VS.TALK_MS) { if (p.seen - p.to > VS.SPELL_MS) p.from = p.seen; p.to = now; } p.seen = now; }
  /* the race ms its words may have been held up from: now, unless a silence has only just ended */
  since(i, now) { const p = this.P[i]; return (now - p.to < VS.SPELL_MS ? Math.max(p.from, now - VS.KEEP_CUT_MS) : now) - this.R.start; }
  /* how long nothing has come from it, ms: not counting before the start, nor before this object was there to hear */
  quiet(i, now) { const p = this.P[i]; return now - (p.gone || Math.max(p.seen, p.on, this.woke, this.R.start)); }

  raceHello(ws, h, pid, now) {
    const a = ws.deserializeAttachment(), who = pid.slice(0, 20);
    if (!a || a.r === 'shut' || a.said) return undefined;
    let R = this.R, i = -1;
    if (!R) {
      if (a.as === 'guest' || h.token) return this.refuse(ws, 'gone');   // a seat in a race that has gone
      R = this.R = { code: a.code, kind: a.as === 'match' ? 'match' : 'friend', made: now, met: now, n: 0, offs: 0, secs: 0, track: valid(h.track) ? h.track : random(new Uint8Array(1))[0] % (a.as === 'match' ? SET.length : Math.min(2, SET.length)), after: null, start: 0, verdict: null, homeAt: 0, over: 0, seats: [] };
      i = 0;
    } else {
      /* whose seat: the token's, or the same player's without it (the link tapped again, the browser that threw the page away) */
      if (h.token) i = R.seats.findIndex(s => s.token === h.token);
      if (i < 0) i = R.seats.findIndex(s => s.who === who);
      if (i >= 0) {
        /* the same player in another window. Before a race and after it the newest window has the seat, and the other is told (4001), or told now if its line was down then. During one the car is in the other window, so that is where they are sent, also while that one's line is down; but a page loaded again (it has the seat's token, and the old one has fallen silent) has lost its car, and says so */
        const s = R.seats[i], had = this.P[i].page;
        if (had && h.page < had) return this.refuse(ws, 'moved');
        if (had && h.page === had && h.turn < this.P[i].turn) return this.shut(ws, 4000, 'late');   // the page's own earlier try, held up on the way and overtaken by the next
        if (had && h.page !== had && this.racing(now) && s.ms === null && !s.out && (!h.token || (this.sock(i) && now - this.P[i].seen < 1500))) return this.refuse(ws, 'playing');
      } else if (R.start || R.over || R.verdict) return this.refuse(ws, R.over || R.verdict ? 'over' : 'full');
      else if (R.seats.length < 2) i = R.seats.length;
      else if (R.kind === 'friend' && !R.n && !this.here(1) && now - this.P[1].gone >= VS.STAND_IN_MS) { const old = this.sock(1); if (old) this.refuse(old, 'full'); R.seats.length = 1; i = 1; }
      else return this.refuse(ws, 'full');
    }
    const s = R.seats[i], back = !!s, old = back && this.sock(i), same = !!old && old.deserializeAttachment().page === h.page, p = back ? this.P[i] : this.P[i] = phone();
    if (old) this.shut(old, same ? 4000 : 4001, same ? 'again' : 'moved');
    if (R.start && !R.over && !this.racing(now) && !same) { this.off(i, 'away', now); if (!this.R) return this.refuse(ws, 'gone'); }   // a page only just come has no car on the grid
    if (!back) R.seats[i] = { name: nameOf(pid), who, token: hex(16), look: h.look, again: false, ms: null, at: 0, out: null, left: false };
    const here_ = s && s.left && !this.racing(now), dressed = s && s.look.join() !== h.look.join();
    if (here_) s.left = false;
    if (dressed) s.look = h.look;
    const idle = !!R.idle, chose = back && this.choosing(i) && valid(h.track) && h.track !== R.track; R.idle = 0;
    if (chose) R.track = h.track;
    if (!back || here_ || dressed || idle || chose) this.save();
    this.heard(i, now); p.gone = 0; p.cut = false; p.on = now; p.page = h.page; p.turn = h.turn;
    ws.serializeAttachment({ ...a, seat: i, said: true, page: h.page, turn: h.turn, ready: false, hid: 0, ...(this.choosing(i) ? { track: R.track } : {}) });
    this.send(ws, { t: 'hi', seat: i, token: R.seats[i].token, code: R.code, kind: R.kind, n: R.n, track: R.track, after: valid(R.after) ? R.after : null, start: R.start, over: !!R.over, verdict: R.verdict, seats: [this.seat(0), this.seat(1)], now });
    if (chose) this.chosen(i);
    this.tell(1 - i, { t: 'seat', i, ...this.seat(i), back });
    if (!R.start) this.wake(this.until(now));
    return this.tick(now);
  }
  raceSays(ws, a, b, now, q) {
    const R = this.R, i = a.seat, s = R && R.seats[i], type = b[0];
    if (!s) return undefined;
    const p = this.P[i];
    this.heard(i, now);
    if (type === VMSG.SYNC) { const m = decodeSync(b); if (m && m.s === null) this.send(ws, encodeSync(m.c, now)); return undefined; }
    if (type === VMSG.POSE) {
      const o = decodeVPose(b);
      if (!o || !R.start || s.out) return undefined;
      if (p.gone) this.back(i, now);
      const el = now - R.start;
      if (o.t <= el + VS.EARLY_MS) p.lag = Math.max(0, el - o.t);
      /* kept to judge a finish by: the last place short of the line. One from the future, behind the last, or further on than any car goes is no place */
      if (o.t <= el + VS.EARLY_MS && o.dist < this.metres() && follows(p.pose, o)) p.pose = { t: o.t, dist: o.dist };
      this.tell(1 - i, b);
    } else if (type === VMSG.READY && b.length === 3) {
      if (b[1] !== (R.n & 255) || b[2] !== R.track || R.start || this.isReady(i)) return undefined;   // ready for another track than the one it is on now is not ready
      p.gone = 0; this.note(i, { ready: true, hid: 0 });
      this.tell(1 - i, { t: 'seat', i, ...this.seat(i) });
      if (R.seats.length === 2 && [0, 1].every(k => this.isReady(k) && this.here(k))) {
        R.start = now + (R.n || R.kind === 'match' ? VS.LEAD : VS.LEAD_FIRST);   // two who met through the finder are both on its screen already
        for (const x of this.P) x.pose = null;
        this.save(); this.wake(R.start + VS.RACE_MS);
        this.all({ t: 'go', n: R.n, track: R.track, start: R.start, now });
      }
      return undefined;
    } else if (type === VMSG.FIN) {
      const f = decodeFin(b);
      if (!f || f.n !== (R.n & 255) || !R.start || now < R.start || s.ms !== null || s.out) return undefined;
      const el = now - R.start, c = readClaim(f.ms, el, p.pose, this.metres(), SET[R.track].floor, this.since(i, now), p.lag), won = R.seats[1 - i].ms;
      if (c.ms === null) return undefined;   // its own last place is further off than any car could have come since: not home, whatever it says
      s.ms = R.verdict && won !== null && c.ms <= won ? Math.max(el, won + 1) : c.ms; s.at = now;   // its own time; but once the room has spoken nobody is home before the winner, and a claim to have been counts as when it came
      this.save();
      if (R.verdict) this.all({ t: 'home', i, ms: s.ms });
    } else if (type === VMSG.AGAIN) {
      if (!R.verdict || s.left || s.again) return undefined;
      if (!valid(R.after)) R.after = valid(b[1]) ? b[1] : (R.track + 1) % SET.length;   // the first to ask chooses; whoever says yes, says yes to that
      s.again = true; this.save(); this.all({ t: 'again', i, track: R.after });
      if (R.over && R.seats.every(x => x.again && !x.left)) this.next(now);
      return undefined;
    } else if (type === VMSG.TRACK) {
      if (b.length !== 3 || b[1] !== (R.n & 255) || !this.choosing(i) || !valid(b[2]) || b[2] === R.track) return undefined;
      R.track = b[2]; this.note(i, { track: b[2] }); this.chosen(i);   // kept on the socket and not written: a thumb goes through the five as fast as it likes
      return undefined;
    } else if (type === VMSG.BYE) return this.leave(i, now);
    else if (type === VMSG.AWAY) { this.note(i, { hid: now }); return this.away(i, now); }
    else if (type === VMSG.BACK) this.back(i, now);
    else if (type >= VMSG.REACT && type < VMSG.REACT + REACTIONS.length && b.length === 1) { if (now - q.react < VS.REACT_GAP) return undefined; q.react = now; this.tell(1 - i, b); return undefined; }
    return this.tick(now);
  }
  /* another track: both are told, and neither is ready until it has built it */
  chosen(i) { for (const k of [0, 1]) this.note(k, { ready: false }); this.all({ t: 'track', i, track: this.R.track }); }
  /* a phone out of touch: its page put away, or its socket gone. Before the start the count is called off and it may come back; during the race it has VS.KEEP_MS */
  away(i, now) {
    const R = this.R, p = this.P[i];
    if (!R || !R.seats[i]) return undefined;
    if (!p.gone) {   // else its page was put away before its socket went
      p.gone = now;
      if (R.start && !R.over && !this.racing(now)) { this.off(i, 'away', now); if (!this.R) return undefined; }
      else if (!R.start) this.note(i, { ready: false });
      this.tell(1 - i, { t: 'seat', i, ...this.seat(i) });
    }
    if (this.nobody() && this.racing(now)) this.wake(now + VS.KEEP_MS + 500);   // nobody here: the alarm clears up, as no message will
    return this.tick(now);
  }
  back(i, now) { const p = this.P[i]; if (!p.gone) return; p.gone = 0; p.cut = false; p.on = now; this.note(i, { hid: 0 }); this.tell(1 - i, { t: 'seat', i, ...this.seat(i), back: true }); }
  /* the count called off, for both: each is told, and each says again when it is ready. i: whose doing it was */
  off(i, why, now) {
    const R = this.R;
    R.start = 0; R.met = now; for (const k of [0, 1]) this.note(k, { ready: false });
    if (++R.offs > VS.OFFS_MAX) return this.end('nobody');
    this.save(); this.wake(this.until(now));
    return this.all({ t: 'off', i, why });
  }
  /* a player who says they are going */
  leave(i, now) {
    const R = this.R, s = R.seats[i], ws = this.sock(i), p = this.P[i], count = !!R.start && !R.over && !this.racing(now);
    if (ws) this.shut(ws, 1000, 'bye');
    p.gone = p.gone || now; s.left = true;
    const gone = { t: 'seat', i, name: s.name, look: s.look, here: false, left: true };
    if (this.racing(now)) {
      if (s.ms === null && !s.out) { s.out = 'left'; this.tell(1 - i, { t: 'out', i, why: 'left' }); }
      this.tell(1 - i, gone); this.save();
      if (this.nobody()) this.wake(now + VS.KEEP_MS + 500);
      return this.tick(now);
    }
    this.tell(1 - i, gone);
    /* after a race the room stays for the other, who may only have dropped out at the line and has yet to hear who won */
    if (R.over) { if (R.seats.every(x => x.left)) return this.end('left'); this.save(); return undefined; }
    /* before one: a friend's seat is free again for the link; the host gone, or either of two strangers or of two who wanted a rematch, ends it */
    if (R.kind !== 'friend' || i !== 1 || R.n) return this.end('left');
    R.seats.length = 1; this.P[1] = phone();
    if (count) this.off(1, 'left', now); else this.save();
    return undefined;
  }
  next(now) {
    const R = this.R;
    if (R.n + 1 >= VS.RUNS_MAX) return this.end('nobody');
    R.n++; R.offs = 0; R.track = valid(R.after) ? R.after : (R.track + 1) % SET.length; R.after = null; R.start = 0; R.verdict = null; R.over = 0; R.homeAt = 0; R.met = now;
    for (const s of R.seats) Object.assign(s, { again: false, ms: null, at: 0, out: null, left: false });
    for (const k of [0, 1]) { this.note(k, { ready: false }); Object.assign(this.P[k], { pose: null, cut: false }); }
    this.save(); this.wake(now + VS.MEET_MS);
    return this.all({ t: 'next', n: R.n, track: R.track });
  }
  /* before a race: until when it is waited for. Two who are both on its screen have a moment; a friend has as long as it takes to open a link, from when anybody was last here */
  until(now) { const R = this.R; return Math.min(R.made + VS.LIFE_MS, R.kind === 'match' || R.n ? R.met + VS.MEET_MS : Math.max(R.made, ...R.seats.map((s, i) => (this.here(i) ? now : this.P[i].gone))) + VS.WAIT_MS); }
  /* what time alone decides, asked again with every message, by the quick timer and by the alarm (slow), which sets the next one */
  tick(now, slow) {
    const R = this.R;
    if (!R) return undefined;
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.r === 'race' && !a.said && now - a.at > 15000) this.shut(ws, 4000, 'silent'); }
    if (!R.start) {
      const until = this.until(now);
      if (now >= until - 50) return this.end(R.kind === 'match' || R.n ? 'noshow' : 'nobody');
      if (slow) { if (!R.idle && this.nobody()) { R.idle = now; this.save(); } this.wake(until); }   // idle: found with nobody here. The object sleeps and forgets when they went, and each look would start the wait again
      return undefined;
    }
    if (!R.over && now >= R.start) this.judge(now);
    if (!this.R || !R.start || !slow) return undefined;
    if (R.over && now >= R.over + VS.AGAIN_MS - 50) return this.end('nobody');
    return this.wake(R.over ? R.over + VS.AGAIN_MS : this.nobody() ? now + VS.KEEP_MS + 500 : Math.max(now + 5000, R.start + VS.RACE_MS));
  }
  judge(now) {
    const R = this.R, el = now - R.start;
    let due = Infinity;
    R.seats.forEach((s, i) => {
      if (s.ms !== null || s.out) return;
      const p = this.P[i], keep = p.cut ? VS.KEEP_CUT_MS : VS.KEEP_MS, q = this.quiet(i, now);
      if (q >= keep || el >= VS.RACE_MS) { s.out = el >= VS.RACE_MS ? 'late' : p.cut ? 'cut' : 'left'; this.save(); this.all({ t: 'out', i, why: s.out }); }
      else due = Math.min(due, now + keep - q);
    });
    if (!R.verdict) {
      const k = R.seats.findIndex(s => s.ms !== null);
      let speak = false;
      if (k < 0) speak = R.seats.every(s => s.out);
      else {
        /* one is home. Could the other have been there first? Its last place says so, or its own word, which is waited for: a moment for a phone that is talking (counted from when a silence of its last ended, as what it held back comes a message at a time), longer for one that fell quiet or lost the room to a restart */
        const one = R.seats[k], x = R.seats[1 - k], p = this.P[1 - k], from = Math.max(one.at, p.on, p.to, this.woke), last = Math.max(p.seen, p.on, this.woke, R.start), silent = !!p.gone || now - last > VS.TALK_MS;   // last: when it was last heard, which the news that its socket has gone, often seconds late, does not change
        if (x.ms !== null || !stillOpen(one.ms, { ms: x.ms, out: x.out, pose: p.pose }, this.metres())) speak = true;
        else { const until = p.cut ? p.gone + VS.KEEP_CUT_MS : silent ? Math.max(from, last) + VS.HOLD_GONE_MS : from + VS.HOLD_MS; if (now >= until) speak = true; else due = Math.min(due, until, silent ? Infinity : last + VS.TALK_MS + 1); }
      }
      if (speak) {
        R.verdict = { n: R.n, ...decide(R.seats) }; R.homeAt = now; this.save();
        this.all({ t: 'verdict', ...R.verdict, ms: R.seats.map(s => s.ms), out: R.seats.map(s => s.out) });
      }
    }
    if (R.verdict) {
      R.seats.forEach((s, i) => { if (s.ms !== null || s.out) return; if (now - R.homeAt >= VS.HOME_MS) { s.out = 'late'; this.all({ t: 'home', i, ms: null }); } else due = Math.min(due, R.homeAt + VS.HOME_MS); });
      if (R.seats.every(s => s.ms !== null || s.out)) {
        R.over = now; R.secs = (R.secs || 0) + (now - R.start + VS.LEAD) / 1000; this.save(); this.all({ t: 'over' });
        /* nobody here: over at once if nobody got home, or both have said they were going; else kept a while for the one who dropped out and has yet to hear how it went */
        if (this.nobody() && (!R.seats.some(x => x.ms !== null) || R.seats.every(x => x.left))) return this.end('nobody');
        if (R.seats.every(x => x.again && !x.left)) return this.next(now);
        this.wake(now + VS.AGAIN_MS);
        return undefined;
      }
    }
    if (due < Infinity) this.soon(due);
    return undefined;
  }
  /* over, and nothing left behind */
  end(why) {
    const code = this.R && this.R.code, secs = this.R ? Math.round(this.R.secs || 0) : 0;
    this.R = null; clearTimeout(this.timer); this.timer = null; this.P = [phone(), phone()]; this.alarmAt = 0;
    for (const ws of this.ctx.getWebSockets()) { this.send(ws, { t: 'end', why }); this.shut(ws, 1000, 'over'); }
    this.ctx.storage.deleteAlarm(); this.ctx.storage.deleteAll();
    if (code) this.ctx.waitUntil(finder(this.env).release(code, secs).catch(() => { /* it runs out by itself */ }));
  }

  /* ---- FINDING SOMEBODY ---- */
  open() { const sql = this.ctx.storage.sql; if (!this.made) { sql.exec('CREATE TABLE IF NOT EXISTS open (code TEXT PRIMARY KEY, until INTEGER) WITHOUT ROWID'); sql.exec('CREATE TABLE IF NOT EXISTS tally (day INTEGER PRIMARY KEY, n INTEGER, secs INTEGER) WITHOUT ROWID'); this.made = true; } return sql; }
  /* a race asked for: '' if it may be opened, 'busy' while too many are, 'day' when the day's are spent */
  admit(code) {
    const sql = this.open(), now = Date.now(), day = Math.floor(now / 86400000);
    if (sql.exec('SELECT 1 FROM open WHERE code = ? AND until > ?', code, now).toArray().length) return '';   // the other of two, or the host back
    if (sql.exec('SELECT COUNT(*) AS n FROM open WHERE until > ?', now).one().n >= VS.RACES_MAX) return 'busy';
    const today = sql.exec('SELECT n, secs FROM tally WHERE day = ?', day).toArray()[0];
    if (today && (today.n >= VS.RACES_DAY || today.secs >= VS.DAY_SECS)) return 'day';
    if (today) sql.exec('UPDATE tally SET n = n + 1 WHERE day = ?', day); else { sql.exec('DELETE FROM tally'); sql.exec('INSERT INTO tally (day, n, secs) VALUES (?, 1, 0)', day); }
    sql.exec('DELETE FROM open WHERE until <= ?', now);
    sql.exec('INSERT OR REPLACE INTO open (code, until) VALUES (?, ?)', code, now + VS.WAIT_MS * 2);
    return '';
  }
  /* a race over: its place given back, and the seconds it was driven for added to the day's */
  release(code, secs) { const sql = this.open(); sql.exec('DELETE FROM open WHERE code = ?', code); if (secs > 0) sql.exec('UPDATE tally SET secs = secs + ? WHERE day = ?', Math.min(secs, VS.LIFE_MS / 1000), Math.floor(Date.now() / 86400000)); }
  count() { return this.open().exec('SELECT COUNT(*) AS n FROM open WHERE until > ?', Date.now()).one().n; }

  /* those who are there: said hello, and heard from since (a phone can go without its socket closing) */
  people(except) { const out = [], now = Date.now(); for (const ws of this.ctx.getWebSockets()) { if (ws === except) continue; const a = ws.deserializeAttachment(); if (a && a.r === 'find' && a.said && now - this.last(ws, a) <= VS.FIND_STALE_MS) out.push({ ws, a }); } return out; }
  last(ws, a) { const ping = this.ctx.getWebSocketAutoResponseTimestamp(ws); return Math.max(a.at, ping ? ping.getTime() : 0); }
  by(id) { return this.people().find(p => p.a.id === id) || null; }
  set(ws, more) { const a = { ...ws.deserializeAttachment(), ...more }; try { ws.serializeAttachment(a); } catch (e) { /* closing */ } return a; }
  findIn(now) {
    /* full, or getting there: those who never said hello, and those not heard from (a page pings every 50 s), are let go first */
    let n = this.ctx.getWebSockets().length;
    if (n >= VS.FIND_MAX / 2) for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a.r === 'shut' || now - this.last(ws, a) > (a.said ? VS.FIND_STALE_MS : 10000)) { if (a.r !== 'shut') { this.shut(ws, 4000, 'silent'); this.findGone(ws, a); } n--; } }
    if (n >= VS.FIND_MAX) return json({ ok: false, full: true }, 503);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ r: 'find', at: now });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  findHello(ws, pid, now) {
    const used = new Set(this.people().map(p => p.a.id));
    let id = 1; while (used.has(id)) id++;
    this.set(ws, { said: true, id, name: nameOf(pid), who: pid.slice(0, 20), seek: 0, track: 255, call: 0, with: 0, yes: false, until: 0, no: [], by: [] });
    this.send(ws, { t: 'hi', id, name: nameOf(pid) });
    const w = this.people(ws).find(p => p.a.seek && !this.held(p.a, now) && p.a.who !== pid.slice(0, 20));   // somebody already waiting
    if (w) { this.send(ws, { t: 'call', id: w.a.id, name: w.a.name }); if (!w.a.called) this.set(w.ws, { called: true }); }
  }
  held(a, now) { return !!a.with && now < a.until; }
  findSays(ws, a, b, now) {
    const type = b[0], id = b.length === 3 ? b[1] | b[2] << 8 : 0;
    a = this.set(ws, { at: now });
    if (type === VMSG.SEEK) {
      if (!a.seek || b[1] === 1 || (b.length === 3 && b[2] !== a.track)) a = this.set(ws, { seek: a.seek || now, ...(b.length === 3 ? { track: b[2] } : {}), ...(b[1] === 1 ? { by: [] } : {}) });   // a 1: a run of theirs has ended, so whoever they let go by during it may be offered again
      this.pair(ws, a, now);
    } else if (type === VMSG.STOP) { this.let(ws, a, 'stop'); this.set(ws, { seek: 0 }); this.unsay(ws); }
    else if (type === VMSG.YES) {
      const o = this.by(id);
      if (!o || o.ws === ws) return this.send(ws, { t: 'no', id, why: 'gone' });
      if (a.with === id && this.held(a, now)) { a = this.set(ws, { yes: true }); if (o.a.with === a.id && o.a.yes) return this.match(ws, a, o); this.send(o.ws, { t: 'yes', id: a.id }); return undefined; }
      /* somebody who heard a call answers it: the caller is asked, with this one's yes already given */
      if (!o.a.seek || this.held(o.a, now) || o.a.who === a.who) return this.send(ws, { t: 'no', id, why: o.a.seek ? 'busy' : 'gone' });
      this.hold(ws, a, o, now, true);
    } else if (type === VMSG.NO || type === VMSG.LATER) { if (a.with === id) this.let(ws, a, type === VMSG.NO ? 'no' : 'late'); }
    return undefined;
  }
  /* two offered each other: OFFER_MS to say yes. asked: the first has already said it */
  hold(ws, a, o, now, asked) {
    const until = now + OFFER_MS;
    this.set(ws, { with: o.a.id, yes: !!asked, until }); this.set(o.ws, { with: a.id, yes: false, until });
    this.send(ws, { t: 'offer', id: o.a.id, name: o.a.name, me: !!asked, them: false, ms: OFFER_MS });
    this.send(o.ws, { t: 'offer', id: a.id, name: a.name, me: false, them: !!asked, ms: OFFER_MS });
    this.unsay(o.ws); this.unsay(ws);
  }
  /* a call taken back, where one had been made: at most one of each a minute from anybody, so that looking and not looking in turn tells nobody anything */
  unsay(ws) { const a = ws.deserializeAttachment(); if (!a.called) return; this.set(ws, { called: false }); this.tellFree(ws, { t: 'gone', id: a.id }); }
  /* a seeker: another one free, not turned down by either, nor let go by since either's last run ended; else a call to everybody else */
  pair(ws, a, now) {
    if (this.held(a, now)) return;
    const free = this.people(ws).filter(p => p.a.seek && !this.held(p.a, now) && p.a.who !== a.who && ![a.no, a.by].some(l => l.includes(p.a.who)) && ![p.a.no, p.a.by].some(l => l.includes(a.who))).sort((x, y) => x.a.seek - y.a.seek)[0];
    if (free) return this.hold(ws, a, free, now, false);
    if (now - (a.call || 0) < VS.CALL_GAP_MS || now - (this.calledAt || 0) < VS.CALLS_GAP_MS) return;
    this.calledAt = now;
    this.set(ws, { call: now, called: true });
    this.tellFree(ws, { t: 'call', id: a.id, name: a.name });
  }
  /* to everybody not looking for a race themselves */
  tellFree(ws, m) { const now = Date.now(), me = ws.deserializeAttachment(); for (const p of this.people(ws)) if (!p.a.seek && !this.held(p.a, now) && p.a.who !== me.who) this.send(p.ws, m); }
  /* an offer let go: turned down (no: never again), run out with nobody's hand free to press it (late: not again in this run), or its other half gone */
  let(ws, a, why) {
    if (!a.with) return;
    const o = this.by(a.with), mine = o && o.a.with === a.id, list = why === 'no' ? 'no' : 'by', add = (x, who) => ({ [list]: [...x[list], who].slice(-6) });
    this.set(ws, { with: 0, yes: false, until: 0, ...(o && why !== 'stop' ? add(a, o.a.who) : {}) });
    if (!mine) return;
    this.set(o.ws, { with: 0, yes: false, until: 0, ...(why !== 'stop' && why !== 'gone' ? add(o.a, a.who) : {}) });
    this.send(o.ws, { t: 'no', id: a.id, why });
  }
  async match(ws, a, o) {
    /* on the track of whoever has been looking longer (one who only answered a call was not looking) */
    const since = x => x.seek || Infinity, first = since(a) < since(o.a) ? a : o.a, track = valid(first.track) ? first.track : random(new Uint8Array(1))[0] % SET.length;
    const code = makeCode(random);
    this.set(ws, { with: 0, yes: false, until: 0, seek: 0 }); this.set(o.ws, { with: 0, yes: false, until: 0, seek: 0 });
    if (this.admit(code)) { for (const w of [ws, o.ws]) this.send(w, { t: 'no', id: 0, why: 'busy' }); return; }
    this.send(ws, { t: 'match', code, name: o.a.name, track }); this.send(o.ws, { t: 'match', code, name: a.name, track });
  }
  findGone(ws, a) { if (!a.said) return; this.let(ws, a, 'gone'); if (a.called) for (const p of this.people(ws)) this.send(p.ws, { t: 'gone', id: a.id }); }
}
const OFFER_MS = 20000;
