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
   each runs out. Nothing else about a person is read, stored or logged:
   the name is made from the hash of the 24 random letters the browser
   made up, as on the leaderboards, and the letters are not kept.

   A RACE IS NEVER SIMULATED HERE. Places are relayed as they come; the
   room keeps the last of each in memory, to judge a finish by.

   Open only when the rooms are (ROOMS and the dashboard's ROOMS_OPEN,
   worker/index.js) and RACES_ON below is true. */
import { DurableObject } from 'cloudflare:workers';
import { VS, VMSG, decide, decodeFin, decodeSync, decodeVPose, encodeSync, isCode, makeCode, readClaim, readHello, stillOpen } from '../crazygames/game/src/versus/rules.js';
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
  const inner = path => new Request('https://races' + path, { headers: { Upgrade: 'websocket' } });   // nothing of the visitor's own request goes in
  if (url.pathname === VS.FIND) return finder(env).fetch(inner('/find'));
  const code = url.searchParams.get('code'), as = url.searchParams.get('as');
  if (!isCode(code)) return json({ ok: false, error: 'code' }, 400);
  const makes = as === 'host' || as === 'match';
  /* only a phone asking for a race may open one, and only while there is room */
  const mode = makes ? (await finder(env).admit(code) ? as : 'busy') : 'guest';
  return env.RACES.get(env.RACES.idFromName('race-' + code)).fetch(inner('/race?code=' + code + '&as=' + mode));
}

export class Races extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.rate = new Map();        // per socket: this second's count and the last reaction
    this.R = null; this.read = false;   // the race's record, once read
    this.pose = [null, null];     // the last place each seat sent short of the line, and when anything last came from it
    this.seen = [0, 0];
    this.timer = null; this.timerAt = 0;
  }
  async fetch(request) {
    const url = new URL(request.url), now = Date.now();
    if (url.pathname === '/find') return this.findIn(now);
    await this.load(now);
    const code = url.searchParams.get('code'), as = url.searchParams.get('as'), pair = new WebSocketPair(), server = pair[1];
    this.ctx.acceptWebSocket(server);
    const no = as === 'busy' ? 'busy' : !this.R && as === 'guest' ? 'gone' : null;
    server.serializeAttachment({ r: 'race', seat: -1, as, code, at: now });
    if (!this.R && !no) this.wake(now + 20000);   // one who asks for a race and never says hello does not hold its place among the open ones
    if (no) this.refuse(server, no);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  refuse(ws, why) { this.send(ws, { t: 'no', why }); this.shut(ws, 4004, why); }
  shut(ws, code, why) { const a = ws.deserializeAttachment(); try { ws.serializeAttachment({ ...a, r: 'shut' }); ws.close(code, why); } catch (e) { /* closed already */ } this.rate.delete(ws); }
  send(ws, m) { try { ws.send(m instanceof Uint8Array ? m : JSON.stringify(m)); } catch (e) { /* a closing socket */ } }

  /* every message, of either kind of object */
  async webSocketMessage(ws, msg) {
    const now = Date.now(), a = ws.deserializeAttachment();
    if (!a || a.r === 'shut') return;
    let q = this.rate.get(ws);
    if (!q) { q = { t0: now, n: 0, react: 0 }; this.rate.set(ws, q); }
    if (now - q.t0 >= 1000) { q.t0 = now; q.n = 0; }
    if (++q.n > VS.RATE_MAX) return this.drop(ws, 4008, 'too fast', now);
    if (typeof msg === 'string') {
      if (msg.length > VS.HELLO_MAX) return this.drop(ws, 4009, 'too big', now);
      if (a.said) return;   // one hello a socket; 'ping' never gets here
      const h = readHello(msg, PLAYER);
      if (!h) return;
      if (h.v !== VS.REV) return this.refuse(ws, 'old');
      const pid = await hash('player ' + h.key);
      if (a.r === 'find') return this.findHello(ws, pid, now);
      await this.load(now);
      return this.raceHello(ws, h, pid, now);
    }
    if (msg.byteLength > VS.MSG_MAX) return this.drop(ws, 4009, 'too big', now);
    const b = new Uint8Array(msg);
    if (!b.length || !a.said) return;
    if (a.r === 'find') return this.findSays(ws, a, b, now);
    await this.load(now);
    return this.raceSays(ws, a, b, now, q);
  }
  async drop(ws, code, why, now) { const a = ws.deserializeAttachment(); this.shut(ws, code, why); if (a.r === 'race') { await this.load(now); if (a.seat < 0) await this.never(a); else this.away(a.seat, now); } else this.findGone(ws, a); }
  async webSocketClose(ws, code) {
    const now = Date.now(), a = ws.deserializeAttachment();
    this.rate.delete(ws);
    try { ws.serializeAttachment({ ...a, r: 'shut' }); ws.close(code === 1005 || code === 1006 || !code ? 1000 : code, 'bye'); } catch (e) { /* closed already */ }
    if (!a || a.r === 'shut') return;
    if (a.r === 'find') return this.findGone(ws, a);
    await this.load(now);
    if (a.seat < 0) return this.never(a);
    return this.away(a.seat, now);
  }
  async webSocketError(ws) { return this.webSocketClose(ws, 1006); }
  async alarm() { const now = Date.now(); await this.load(now); if (this.R) return this.tick(now, true); for (const ws of this.ctx.getWebSockets()) { this.never(ws.deserializeAttachment()); this.shut(ws, 4000, 'silent'); } return undefined; }
  never(a) { if (!this.R && a && a.r === 'race' && a.seat < 0 && (a.as === 'host' || a.as === 'match')) return finder(this.env).release(a.code).catch(() => { /* it runs out by itself */ }); return undefined; }

  /* ---- ONE RACE ---- */
  async load(now) {
    if (this.read) return;
    this.R = (await this.ctx.storage.get('race')) || null; this.read = true;
    const R = this.R;
    if (!R) return;
    this.seen = [now, now];
    /* woken with a race under way and a seat's socket gone: the room itself was restarted (a deploy), not the player */
    if (R.start && !R.verdict) {
      const [a, b] = R.seats, none = !this.sock(0) && !this.sock(1), both = none && a.gone && b.gone && Math.abs(a.gone - b.gone) < 2000;   // or each was told its socket was closing as the room went down: both at once is the room, not two players
      let cut = false; R.seats.forEach((s, i) => { if (!this.sock(i) && (!s.gone || both) && !s.out && s.ms === null) { s.gone = now; s.cut = true; cut = true; } });
      if (cut) { this.save(); this.wake(now + VS.KEEP_CUT_MS); }
    }
  }
  save() { this.ctx.storage.put('race', this.R); }
  wake(at) { this.ctx.storage.setAlarm(at); }   // the slow clock, which outlives the object
  soon(at) { if (this.timer && this.timerAt <= at) return; clearTimeout(this.timer); this.timerAt = at; this.timer = setTimeout(() => { this.timer = null; if (this.R) this.tick(Date.now()); }, Math.max(0, at - Date.now()) + 5); }   // the quick one, only while a race is being decided
  sock(i) { for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.r === 'race' && a.said && a.seat === i) return ws; } return null; }
  tell(i, m) { const ws = this.sock(i); if (ws) this.send(ws, m); }
  all(m) { this.tell(0, m); this.tell(1, m); }
  here(i) { const s = this.R.seats[i]; return !!s && !s.gone && !!this.sock(i); }
  metres() { return SET[this.R.track].metres; }
  /* what a phone is told of a seat: never its token */
  seat(i) { const s = this.R.seats[i]; return s ? { name: s.name, look: s.look, here: this.here(i), ready: !!s.ready, again: !!s.again, ms: s.ms, out: s.out } : null; }

  raceHello(ws, h, pid, now) {
    const a = ws.deserializeAttachment(), who = pid.slice(0, 20);
    let R = this.R, i = -1;
    if (!R) {
      if (a.as === 'guest' || h.token) return this.refuse(ws, 'gone');   // a seat in a race that has gone
      R = this.R = { code: a.code, kind: a.as === 'match' ? 'match' : 'friend', made: now, n: 0, track: random(new Uint8Array(1))[0] % SET.length, start: 0, verdict: null, homeAt: 0, over: 0, seats: [] };
      i = 0;
    } else if (h.token) { i = R.seats.findIndex(s => s.token === h.token); if (i < 0) return this.refuse(ws, 'gone'); }
    else {
      const same = R.seats.findIndex(s => s.who === who);
      if (same >= 0) { if (this.sock(same)) return this.refuse(ws, 'own'); i = same; }   // the same player without the token: the seat if it is empty (the browser threw the page away), else their own link opened by themselves
      else if (R.seats.length < 2 && !R.start) i = R.seats.length;
      else return this.refuse(ws, R.over || R.verdict ? 'over' : 'full');
    }
    const back = !!R.seats[i], old = back && this.sock(i);
    if (old) this.shut(old, 4001, 'moved');
    if (!back) R.seats[i] = { name: nameOf(pid), who, token: hex(16), look: h.look, ready: false, again: false, ms: null, at: 0, out: null, gone: 0, cut: false };
    const s = R.seats[i], away = s.gone ? now - s.gone : 0;
    if (!s.out) { s.gone = 0; s.cut = false; s.away = (s.away || 0) + away; }
    s.ready = false; this.seen[i] = now;
    ws.serializeAttachment({ ...a, seat: i, said: true });
    this.save();
    this.send(ws, { t: 'hi', seat: i, token: s.token, code: R.code, kind: R.kind, n: R.n, track: R.track, start: R.start, over: !!R.over, verdict: R.verdict, seats: [this.seat(0), this.seat(1)], now });
    this.tell(1 - i, { t: 'seat', i, ...this.seat(i), back });
    if (!R.start && !R.over) this.wake(now + VS.WAIT_MS);
    this.tick(now);
  }
  raceSays(ws, a, b, now, q) {
    const R = this.R, i = a.seat, s = R && R.seats[i], type = b[0];
    if (!s) return;
    this.seen[i] = now;
    if (type === VMSG.SYNC) { const m = decodeSync(b); if (m && m.s === null) this.send(ws, encodeSync(m.c, now)); return; }
    if (type === VMSG.POSE) {
      const p = decodeVPose(b);
      if (!p || !R.start || s.out) return;
      if (s.gone) this.back(i, now);
      /* kept to judge a finish by: the last place short of the line. One from the future, or behind the last, is no place */
      if (p.t <= now - R.start + VS.EARLY_MS && p.dist < this.metres() && (!this.pose[i] || p.t > this.pose[i].t)) this.pose[i] = { t: p.t, dist: p.dist };
      this.tell(1 - i, b);
    } else if (type === VMSG.READY && b.length === 2) {
      if (b[1] !== (R.n & 255) || R.start || s.ready) return;
      s.gone = 0; s.ready = true; this.save();   // kept: a host waiting alone says nothing for minutes, and the object is put to sleep after ten seconds of that and forgets what only its memory held
      this.tell(1 - i, { t: 'seat', i, ...this.seat(i) });
      if (R.seats.length === 2 && [0, 1].every(k => R.seats[k].ready && this.here(k))) {
        R.start = now + (R.n || R.kind === 'match' ? VS.LEAD : VS.LEAD_FIRST);   // two who met through the finder are both on its screen already
        this.pose = [null, null];
        this.save(); this.wake(R.start + VS.RACE_MS);
        this.all({ t: 'go', n: R.n, track: R.track, start: R.start, now });
      }
      return;
    } else if (type === VMSG.FIN) {
      const f = decodeFin(b);
      if (!f || f.n !== (R.n & 255) || !R.start || now < R.start || s.ms !== null || s.out) return;
      const el = now - R.start, c = readClaim(f.ms, el, this.pose[i], this.metres(), SET[R.track].floor, s.away || 0);
      const won = R.seats[1 - i].ms;
      s.ms = R.verdict && won !== null && c.ms <= won ? Math.max(el, won + 1) : c.ms; s.at = now; s.fair = c.ok;   // its own time; but once the room has spoken nobody is home before the winner, and a claim to have been counts as when it came
      this.save();
      if (R.verdict) this.all({ t: 'home', i, ms: s.ms });
    } else if (type === VMSG.AGAIN) {
      if (!R.verdict || s.left || s.again) return;
      s.again = true; this.save(); this.all({ t: 'again', i });
      if (R.over && R.seats.every(x => x.again && !x.left)) this.next(now);
      return;
    } else if (type === VMSG.BYE) { this.leave(i, now); return; }
    else if (type === VMSG.AWAY) { this.away(i, now, true); return; }
    else if (type === VMSG.BACK) { this.back(i, now); }
    else if (type >= VMSG.REACT && type < VMSG.REACT + REACTIONS.length && b.length === 1) { if (now - q.react < VS.REACT_GAP) return; q.react = now; this.tell(1 - i, b); return; }
    this.tick(now);
  }
  /* a phone out of touch: its page hidden, or its socket gone. Before the start the count is called off and it may come back; during the race it has VS.KEEP_MS */
  away(i, now) {
    const R = this.R, s = R && R.seats[i];
    if (!s || s.gone) return;
    s.gone = now;
    if (R.start && now < R.start - 1500) { R.start = 0; s.ready = false; this.save(); this.wake(now + VS.WAIT_MS); this.tell(1 - i, { t: 'off', i, why: 'away' }); }
    else { if (!R.start) s.ready = false; this.save(); }
    this.tell(1 - i, { t: 'seat', i, ...this.seat(i) });
    if (![0, 1].some(k => this.sock(k)) && R.start && !R.over) this.wake(now + VS.KEEP_MS + 500);   // nobody here: the alarm clears up, as no message will
    this.tick(now);
  }
  back(i, now) { const s = this.R.seats[i]; if (!s.gone || s.out) return; s.away = (s.away || 0) + now - s.gone; s.gone = 0; s.cut = false; this.save(); this.tell(1 - i, { t: 'seat', i, ...this.seat(i), back: true }); }
  /* a player who says they are going */
  leave(i, now) {
    const R = this.R, s = R.seats[i], ws = this.sock(i);
    if (ws) this.shut(ws, 1000, 'bye');
    s.gone = s.gone || now; s.left = true;
    if (R.start && now >= R.start - 1500 && !R.over) { if (s.ms === null && !s.out) { s.out = 'left'; this.tell(1 - i, { t: 'out', i, why: 'left' }); } this.tell(1 - i, { t: 'seat', i, name: s.name, look: s.look, here: false, left: true }); this.save(); if (!this.sock(1 - i)) this.wake(now + VS.KEEP_MS + 500); return this.tick(now); }
    this.tell(1 - i, { t: 'seat', i, name: s.name, look: s.look, here: false, left: true });
    /* before a race: the guest's seat is free again; the host gone, or either of two strangers, ends it */
    if (!R.over && !R.start && R.kind === 'friend' && i === 1) { R.seats.length = 1; this.save(); return undefined; }
    if (!R.over && R.start) { R.start = 0; if (R.kind === 'friend' && i === 1) { R.seats.length = 1; R.seats[0].ready = false; this.save(); this.wake(now + VS.WAIT_MS); this.tell(0, { t: 'off', i, why: 'left' }); return undefined; } }
    if (!R.over || R.seats.every((x, k) => !x || x.left || !this.sock(k))) return this.end('left');
    this.save();
    return undefined;
  }
  next(now) {
    const R = this.R;
    R.n++; R.track = (R.track + 1) % SET.length; R.start = 0; R.verdict = null; R.over = 0; R.homeAt = 0; this.pose = [null, null];
    for (const s of R.seats) Object.assign(s, { ready: false, again: false, ms: null, at: 0, out: null, gone: 0, cut: false, away: 0 });
    this.save(); this.wake(now + VS.AGAIN_MS);
    this.all({ t: 'next', n: R.n, track: R.track });
  }
  /* what time alone decides, asked again with every message, by the quick timer and by the alarm */
  tick(now, slow) {
    const R = this.R;
    if (!R) return;
    for (const ws of this.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a && a.r === 'race' && !a.said && now - a.at > 15000) this.shut(ws, 4000, 'silent'); }
    if (!R.start) { if (slow) { const last = Math.max(R.made, ...R.seats.map((s, i) => (this.sock(i) ? now : s.gone))); if (now - last >= VS.WAIT_MS - 1000 || (R.n > 0 && now - last >= VS.AGAIN_MS - 1000)) this.end('nobody'); else this.wake(last + VS.WAIT_MS); } return; }
    if (now < R.start) return;
    const quiet = i => (R.seats[i].gone ? now - R.seats[i].gone : now - Math.max(this.seen[i], R.start));
    let due = Infinity;
    R.seats.forEach((s, i) => {
      if (s.ms !== null || s.out) return;
      const keep = s.cut ? VS.KEEP_CUT_MS : VS.KEEP_MS, q = quiet(i);
      if (q >= keep || now - R.start >= VS.RACE_MS) { s.out = now - R.start >= VS.RACE_MS ? 'late' : s.cut ? 'cut' : 'left'; this.save(); this.tell(1 - i, { t: 'out', i, why: s.out }); this.tell(i, { t: 'out', i, why: s.out }); }
      else if (!R.verdict) due = Math.min(due, now + keep - q);
    });
    if (!R.verdict) {
      const k = R.seats.findIndex(s => s.ms !== null), one = R.seats[k], x = k >= 0 ? R.seats[1 - k] : null;
      let speak = false;
      if (!one) speak = R.seats.every(s => s.out);
      else if (x.ms !== null || !stillOpen(one.ms, { ms: x.ms, out: x.out, pose: this.pose[1 - k] }, this.metres())) speak = true;
      else { const until = one.at + (quiet(1 - k) > 2000 ? VS.HOLD_GONE_MS : VS.HOLD_MS); if (now >= until) speak = true; else due = Math.min(due, until); }
      if (speak) {
        R.verdict = { n: R.n, ...decide(R.seats) }; R.homeAt = now; this.save();
        this.all({ t: 'verdict', ...R.verdict, ms: R.seats.map(s => s.ms), out: R.seats.map(s => s.out) });
      }
    }
    if (R.verdict && !R.over) {
      R.seats.forEach((s, i) => { if (s.ms !== null || s.out) return; if (now - R.homeAt >= VS.HOME_MS) { s.out = 'late'; this.all({ t: 'home', i, ms: null }); } else due = Math.min(due, R.homeAt + VS.HOME_MS); });
      if (R.seats.every(s => s.ms !== null || s.out)) { R.over = now; this.save(); this.wake(now + VS.AGAIN_MS); this.all({ t: 'over' }); if (![0, 1].some(i => this.sock(i))) return this.end('nobody'); if (R.seats.every(x => x.again && !x.left)) return this.next(now); }
    }
    if (R.over && slow && now - R.over >= VS.AGAIN_MS - 1000) return this.end('nobody');
    if (due < Infinity) this.soon(due);
    return undefined;
  }
  /* over, and nothing left behind */
  end(why) {
    const code = this.R && this.R.code;
    this.R = null; clearTimeout(this.timer); this.timer = null; this.pose = [null, null];
    for (const ws of this.ctx.getWebSockets()) { this.send(ws, { t: 'end', why }); this.shut(ws, 1000, 'over'); }
    this.ctx.storage.deleteAlarm(); this.ctx.storage.deleteAll();
    if (code) this.ctx.waitUntil(finder(this.env).release(code).catch(() => { /* it runs out by itself */ }));
  }

  /* ---- FINDING SOMEBODY ---- */
  open() { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS open (code TEXT PRIMARY KEY, until INTEGER) WITHOUT ROWID'); return this.ctx.storage.sql; }
  admit(code) {
    const sql = this.open(), now = Date.now();
    if (sql.exec('SELECT 1 FROM open WHERE code = ? AND until > ?', code, now).toArray().length) return true;   // the other of two, or the host back
    if (sql.exec('SELECT COUNT(*) AS n FROM open WHERE until > ?', now).one().n >= VS.RACES_MAX) return false;
    sql.exec('DELETE FROM open WHERE until <= ?', now);
    sql.exec('INSERT OR REPLACE INTO open (code, until) VALUES (?, ?)', code, now + VS.WAIT_MS * 2);
    return true;
  }
  release(code) { this.open().exec('DELETE FROM open WHERE code = ?', code); }
  count() { return this.open().exec('SELECT COUNT(*) AS n FROM open WHERE until > ?', Date.now()).one().n; }

  people(except) { const out = []; for (const ws of this.ctx.getWebSockets()) { if (ws === except) continue; const a = ws.deserializeAttachment(); if (a && a.r === 'find' && a.said) out.push({ ws, a }); } return out; }
  by(id) { return this.people().find(p => p.a.id === id) || null; }
  set(ws, more) { const a = { ...ws.deserializeAttachment(), ...more }; try { ws.serializeAttachment(a); } catch (e) { /* closing */ } return a; }
  findIn(now) {
    if (this.ctx.getWebSockets().length >= VS.FIND_MAX) return json({ ok: false, full: true }, 503);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ r: 'find', at: now });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  findHello(ws, pid, now) {
    const used = new Set(this.people().map(p => p.a.id));
    let id = 1; while (used.has(id)) id++;
    this.set(ws, { said: true, id, name: nameOf(pid), who: pid.slice(0, 20), seek: 0, call: 0, with: 0, yes: false, until: 0, no: [] });
    this.send(ws, { t: 'hi', id, name: nameOf(pid) });
    const w = this.people(ws).find(p => p.a.seek && !this.held(p.a, now) && p.a.who !== pid.slice(0, 20));   // somebody already waiting
    if (w) this.send(ws, { t: 'call', id: w.a.id, name: w.a.name });
  }
  held(a, now) { return !!a.with && now < a.until; }
  findSays(ws, a, b, now) {
    const type = b[0], id = b.length === 3 ? b[1] | b[2] << 8 : 0;
    if (type === VMSG.SEEK) {
      if (!a.seek) a = this.set(ws, { seek: now });
      this.pair(ws, a, now);
    } else if (type === VMSG.STOP) { this.let(ws, a, 'stop'); this.set(ws, { seek: 0 }); this.tellFree(ws, { t: 'gone', id: a.id }); }
    else if (type === VMSG.YES) {
      const o = this.by(id);
      if (!o || o.ws === ws) return this.send(ws, { t: 'no', id, why: 'gone' });
      if (a.with === id && this.held(a, now)) { a = this.set(ws, { yes: true }); if (o.a.with === a.id && o.a.yes) return this.match(ws, a, o); this.send(o.ws, { t: 'yes', id: a.id }); return undefined; }
      /* somebody who heard a call answers it: the caller is asked, with this one's yes already given */
      if (!o.a.seek || this.held(o.a, now) || o.a.who === a.who) return this.send(ws, { t: 'no', id, why: o.a.seek ? 'busy' : 'gone' });
      this.hold(ws, a, o, now, true);
    } else if (type === VMSG.NO) { if (a.with === id) this.let(ws, a, 'no'); }
    return undefined;
  }
  /* two offered each other: OFFER_MS to say yes. asked: the first has already said it */
  hold(ws, a, o, now, asked) {
    const until = now + OFFER_MS;
    this.set(ws, { with: o.a.id, yes: !!asked, until }); this.set(o.ws, { with: a.id, yes: false, until });
    this.send(ws, { t: 'offer', id: o.a.id, name: o.a.name, me: !!asked, them: false, ms: OFFER_MS });
    this.send(o.ws, { t: 'offer', id: a.id, name: a.name, me: false, them: !!asked, ms: OFFER_MS });
    this.tellFree(o.ws, { t: 'gone', id: o.a.id }); this.tellFree(ws, { t: 'gone', id: a.id });
  }
  /* a seeker: another one free and not already turned down, else a call to everybody else */
  pair(ws, a, now) {
    if (this.held(a, now)) return;
    const free = this.people(ws).filter(p => p.a.seek && !this.held(p.a, now) && p.a.who !== a.who && !a.no.includes(p.a.who) && !p.a.no.includes(a.who)).sort((x, y) => x.a.seek - y.a.seek)[0];
    if (free) return this.hold(ws, a, free, now, false);
    if (now - (a.call || 0) < CALL_GAP_MS) return;
    this.set(ws, { call: now });
    this.tellFree(ws, { t: 'call', id: a.id, name: a.name });
  }
  /* to everybody not looking for a race themselves */
  tellFree(ws, m) { const now = Date.now(), me = ws.deserializeAttachment(); for (const p of this.people(ws)) if (!p.a.seek && !this.held(p.a, now) && p.a.who !== me.who) this.send(p.ws, m); }
  /* an offer let go: turned down, run out, or its other half gone */
  let(ws, a, why) {
    if (!a.with) return;
    const o = this.by(a.with), mine = o && o.a.with === a.id;
    this.set(ws, { with: 0, yes: false, until: 0, no: o ? [...a.no, o.a.who].slice(-6) : a.no });
    if (!mine) return;
    this.set(o.ws, { with: 0, yes: false, until: 0, no: [...o.a.no, a.who].slice(-6) });
    this.send(o.ws, { t: 'no', id: a.id, why });
  }
  async match(ws, a, o) {
    const code = makeCode(random);
    this.set(ws, { with: 0, yes: false, until: 0, seek: 0 }); this.set(o.ws, { with: 0, yes: false, until: 0, seek: 0 });
    if (!this.admit(code)) { for (const w of [ws, o.ws]) this.send(w, { t: 'no', id: 0, why: 'busy' }); return; }
    this.send(ws, { t: 'match', code, name: o.a.name }); this.send(o.ws, { t: 'match', code, name: a.name });
  }
  findGone(ws, a) { if (!a.said) return; this.let(ws, a, 'gone'); if (a.seek) for (const p of this.people(ws)) this.send(p.ws, { t: 'gone', id: a.id }); }
}
const OFFER_MS = 20000, CALL_GAP_MS = 60000;
