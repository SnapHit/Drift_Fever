/* THE DRIFT FEVER WORKER: /live/* and nothing else (briefs/PARK-LIVE.md).

   driftfever.com is static assets (site/, built by build-site.js). This
   script runs only for the paths wrangler.jsonc names in
   run_worker_first (/live/*), and for a request that matches no asset,
   which it answers 404 exactly as the site did before it existed.

     /live/health   { ok, open }: whether rooms are open; and races: false while racing people is shut by itself (RACES_ON, worker/races.js)
     /live/join     a WebSocket into a room with space (?room=CODE to ask
                    for a friend's room; name and look in the address)
     /live/count    POST: adds one to a few anonymous counts (below)
     /live/stats    those counts, as a page for the author
     /live/say      the one question on the results: is it open, and an answer to it (worker/feedback.js)
     /live/feedback what players tapped and typed, for Claude by a signed request and for the author with his key; a 404 to anybody else
     /live/board    GET a leaderboard, POST a run to it (worker/boards.js)
     /live/ghost    a run on a leaderboard, to race
     /live/boards   the author's page to remove a run; a 404 without BOARD_KEY
     /live/race     a WebSocket into a race with one other person (worker/races.js)
     /live/find     a WebSocket that hears when somebody wants a race
     /live/run      a recorded run of that kind of race: GET one to race, POST one (worker/boards.js)

   THE OFF SWITCH COMES FIRST. Rooms are open only when BOTH the constant
   ROOMS below is true AND the dashboard variable ROOMS_OPEN is "true"
   (or "1"). wrangler.jsonc sets keep_vars, so a deploy never overwrites
   the dashboard's value, and it never defines ROOMS_OPEN itself: with no
   variable set, rooms are shut and the park is solo, saying nothing.

   THE ROOM (LiveRoom, one Durable Object class, SQLite backed, which
   stores nothing) is a dumb, rate limited relay: it never simulates.
   Rooms exist only by name from here, room-0 to room-(ROOMS_MAX - 1),
   each with a fixed code (live/protocol.js roomCode), so a client cannot
   start a room by inventing a name. The Worker fills the lowest room
   with space, so a full room opens the next. The room uses the
   WebSocket Hibernation API: an idle room is not billed for run time,
   and pings are answered by the runtime without waking it.

   Limits that bound the cost (LIVE in live/protocol.js): 11 connections a
   room; an incoming message over 64 bytes, or over 30 in a second,
   closes its socket; anything malformed is dropped; horns, reactions
   and look changes are spaced in the room as well as on the phone. */
import { DurableObject } from 'cloudflare:workers';
import { COUNT, parseCount } from '../crazygames/game/src/count/events.js';
import { statsPage } from './stats.js';
import { board, ghost, admin, run } from './boards.js';
import { races, RACES_ON } from './races.js';
import { say, feedback, Said } from './feedback.js';
import { SAY } from '../crazygames/game/src/feedback/rules.js';
export { Boards } from './boards.js';   // a class, as every export here must be
export { Races } from './races.js';
import { LIVE, MSG, POSE_BYTES, REACTIONS, decodeLook, parseLook, roomCode, roomIndex } from '../crazygames/game/src/live/protocol.js';
import { nameFor } from '../crazygames/game/src/live/names.js';
import { VS } from '../crazygames/game/src/versus/rules.js';

const ROOMS = true;   // the one line: false shuts every room, whatever the dashboard says

function roomsOpen(env) {
  if (!ROOMS) return false;
  const v = String((env && env.ROOMS_OPEN) || '').trim().toLowerCase();
  return v === 'true' || v === '1';
}
/* the cap on rooms; the ROOMS_MAX variable may only lower it (the probes run with 1) */
function roomsMax(env) {
  const v = Math.floor(+((env && env.ROOMS_MAX) || 0));
  return v >= 1 ? Math.min(LIVE.ROOMS_MAX, v) : LIVE.ROOMS_MAX;
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}
const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });

async function join(request, env, url) {
  if (!roomsOpen(env)) return json({ ok: false, open: false }, 503);
  if ((request.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ ok: false, error: 'websocket only' }, 426);
  const max = roomsMax(env), want = roomIndex(url.searchParams.get('room'));
  const order = [];
  if (want >= 0 && want < max) order.push(want);   // a friend's room first, if it has space
  for (let i = 0; i < max; i++) if (i !== want) order.push(i);
  for (const i of order) {
    const inner = new URL('https://room/join');
    inner.searchParams.set('name', (url.searchParams.get('name') || '').slice(0, 40));
    inner.searchParams.set('look', (url.searchParams.get('look') || '').slice(0, 40));
    const headers = new Headers(request.headers);
    headers.set('x-room-code', roomCode(i));
    const stub = env.ROOMS.get(env.ROOMS.idFromName('room-' + i));
    const res = await stub.fetch(new Request(inner, { headers }));
    if (res.status !== 409) return res;   // 101 in, or something wrong: either way, the answer
  }
  return json({ ok: false, full: true }, 503);
}

/* THE COUNTS (22 December 2026, by the author's word): how many visits,
   first drifts, runs and stars a day, and nothing about who
   (crazygames/game/src/count/events.js is the list and says why). The
   Worker reads a message of at most COUNT.BODY_MAX characters, keeps only
   what is on the list, and adds it up in one Durable Object (Counts, SQLite:
   a row for each day, count, kind of device and language). The visitor's
   address and headers are never read into it, stored or logged. A failed
   count is answered as a good one: the game never waits on it.

   /live/stats is open to anyone who knows the address, as the numbers name
   nobody. Setting the dashboard variable STATS_KEY shuts it to everyone
   without ?key= and that word; unset, as shipped, it is open. */
const COUNTING = true;   // the one line: false stops the counting, whatever the game sends
const sydneyDay = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const done = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
const counts = env => env.COUNTS.get(env.COUNTS.idFromName('counts'));

async function count(request, env, url) {
  if (request.method !== 'POST') return notFound();
  if (!COUNTING) return done();
  /* the site's own pages only: a browser names where a POST came from */
  let from = '';
  try { from = new URL(request.headers.get('Origin') || '').host; } catch (e) { from = ''; }
  if (from !== url.host || +(request.headers.get('Content-Length') || 0) > COUNT.BODY_MAX * 2) return done();
  try {
    const c = parseCount(await request.text());
    if (c) await counts(env).add(sydneyDay(Date.now()), c.device, c.lang, c.events);
  } catch (e) { /* not counted */ }
  return done();
}
async function stats(request, env, url) {
  const key = String((env && env.STATS_KEY) || '');
  if (key && url.searchParams.get('key') !== key) return notFound();
  const today = sydneyDay(Date.now()), from = new Date(Date.parse(today + 'T00:00:00Z') - 31 * 86400000).toISOString().slice(0, 10);
  const store = counts(env), rows = await store.since(from), answers = await store.answers(from);
  if (url.searchParams.has('json')) return json({ today, rows, answers });
  return new Response(statsPage(rows, today, answers), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/live/health') return json({ ok: true, open: roomsOpen(env), ...(roomsOpen(env) && !RACES_ON ? { races: false } : {}) });
    if (url.pathname === '/live/join') return join(request, env, url);
    if (url.pathname === COUNT.PATH) return count(request, env, url);
    if (url.pathname === '/live/stats') return stats(request, env, url);
    if (url.pathname === SAY.PATH) return say(request, env, url, counts(env), sydneyDay(Date.now()));
    if (url.pathname === SAY.PAGE) return feedback(request, env, url, counts(env), sydneyDay(Date.now()));
    if (url.pathname === '/live/board') return board(request, env, url);
    if (url.pathname === '/live/ghost') return ghost(request, env, url);
    if (url.pathname === '/live/boards') return admin(request, env, url);
    if (url.pathname === VS.RACE || url.pathname === VS.FIND) return races(request, env, url, roomsOpen(env));
    if (url.pathname === VS.RUN) return run(request, env, url, roomsOpen(env));
    return notFound();
  },
};

export class LiveRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.rate = new Map();   // per socket: the second's count and the last horn, reaction and look. Lost when the room sleeps, which only happens when nobody is sending
    this.swept = 0;
  }
  players(except) {
    const out = [];
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const a = ws.deserializeAttachment();
      if (a && !a.gone) out.push({ ws, a });
    }
    return out;
  }
  broadcast(data, except) { for (const { ws } of this.players(except)) { try { ws.send(data); } catch (e) { /* a closing socket */ } } }
  leave(ws) {
    const a = ws.deserializeAttachment();
    this.rate.delete(ws);
    if (!a || a.gone) return;
    try { ws.serializeAttachment(Object.assign({}, a, { gone: true })); } catch (e) { /* closed already */ }
    this.broadcast(JSON.stringify({ t: 'left', id: a.id }), ws);
  }
  kick(ws, code, reason) { this.leave(ws); try { ws.close(code, reason); } catch (e) { /* closed already */ } }
  /* sockets silent past LIVE.STALE_MS (no message, no ping) are closed, so a phone that vanished stops taking a place */
  sweep(now) {
    if (now - this.swept < LIVE.SWEEP_MS) return;
    this.swept = now;
    for (const { ws, a } of this.players()) {
      const r = this.rate.get(ws), ping = this.ctx.getWebSocketAutoResponseTimestamp(ws);
      const seen = Math.max(a.at || 0, r ? r.seen || 0 : 0, ping ? ping.getTime() : 0);
      if (now - seen > LIVE.STALE_MS) this.kick(ws, 4000, 'silent');
    }
  }
  async fetch(request) {
    const now = Date.now();
    this.sweep(now);
    const here = this.players();
    if (here.length >= LIVE.ROOM_MAX) return json({ full: true }, 409);
    const url = new URL(request.url);
    const used = new Set(here.map(p => p.a.id));
    let id = 1;
    while (used.has(id)) id++;
    const name = nameFor(url.searchParams.get('name')), look = parseLook(url.searchParams.get('look'));
    const code = request.headers.get('x-room-code') || '';
    const pair = new WebSocketPair(), client = pair[0], server = pair[1];
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id, name, look, code, at: now });
    server.send(JSON.stringify({ t: 'hi', id, name, look, code, max: LIVE.ROOM_MAX, players: here.map(p => ({ id: p.a.id, name: p.a.name, look: p.a.look })) }));
    this.broadcast(JSON.stringify({ t: 'join', id, name, look }), server);
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, msg) {
    const now = Date.now();
    let r = this.rate.get(ws);
    if (!r) { r = { t0: now, n: 0, horn: 0, react: 0, look: 0, seen: now }; this.rate.set(ws, r); }
    if (now - r.t0 >= 1000) { r.t0 = now; r.n = 0; }
    r.seen = now;
    if (++r.n > LIVE.RATE_MAX) return this.kick(ws, 4008, 'too fast');
    const size = typeof msg === 'string' ? new TextEncoder().encode(msg).length : msg.byteLength;
    if (size > LIVE.MSG_MAX) return this.kick(ws, 4009, 'too big');
    this.sweep(now);
    if (typeof msg === 'string') return;   // only 'ping' is spoken as text, and the runtime answers it before this
    const a = ws.deserializeAttachment();
    if (!a || a.gone) return;
    const b = new Uint8Array(msg), type = b[0];
    if (type === MSG.POSE) {
      if (b.length !== POSE_BYTES) return;
      const out = new Uint8Array(POSE_BYTES + 1);
      out[0] = MSG.POSE; out[1] = a.id; out.set(b.subarray(1), 2);
      this.broadcast(out, ws);
    } else if (type === MSG.HORN) {
      if (b.length !== 1 || now - r.horn < LIVE.HORN_GAP_ROOM) return;
      r.horn = now;
      this.broadcast(new Uint8Array([MSG.HORN, a.id]), ws);
    } else if (type >= MSG.REACT && type < MSG.REACT + REACTIONS.length) {   // ten since the taunts (12 December 2026); it read six until then
      if (b.length !== 1 || now - r.react < LIVE.REACT_GAP_ROOM) return;
      r.react = now;
      this.broadcast(new Uint8Array([type, a.id]), ws);
    } else if (type === MSG.LOOK) {
      const L = decodeLook(b);
      if (!L || now - r.look < LIVE.LOOK_GAP_ROOM) return;
      r.look = now;
      const name = nameFor(L.name);
      ws.serializeAttachment(Object.assign({}, a, { name, look: L.look }));
      this.broadcast(JSON.stringify({ t: 'look', id: a.id, name, look: L.look }));   // to the sender too: it learns the name the room took
    }
    /* anything else is malformed and dropped */
  }
  async webSocketClose(ws, code) {
    this.leave(ws);
    try { ws.close(code === 1005 || code === 1006 || !code ? 1000 : code, 'bye'); } catch (e) { /* closed already */ }
  }
  async webSocketError(ws) { this.leave(ws); }
}

/* The counts' one store. A ceiling of 30,000 bounds a day's writes, so a flood of made
   up counts cannot use up the account's daily allowance of rows. */
export class Counts extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS counts (day TEXT, e TEXT, dev TEXT, lang TEXT, n INTEGER NOT NULL, PRIMARY KEY (day, e, dev, lang)) WITHOUT ROWID');
    this.day = ''; this.writes = 0;
    this.said = new Said(ctx);   // the answers to the one question (worker/feedback.js), in tables of their own
  }
  tapped(day, m) { return this.said.tapped(day, m); }
  typed(day, m) { return this.said.typed(day, m); }
  answers(from) { return this.said.answers(from); }
  page(from, today) { return this.said.page(from, today); }
  drop(o) { return this.said.drop(o); }
  alarm() { return this.said.sweep(sydneyDay(Date.now())); }
  add(day, dev, lang, events) {
    if (day !== this.day) { this.day = day; this.writes = 0; }
    const each = new Map();
    for (const e of events) each.set(e, (each.get(e) || 0) + 1);
    if (this.writes + each.size > 30000) return;
    this.writes += each.size;
    for (const [e, n] of each) this.sql.exec('INSERT INTO counts (day, e, dev, lang, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT (day, e, dev, lang) DO UPDATE SET n = n + excluded.n', day, e, dev, lang, n);
  }
  since(day) { return this.sql.exec('SELECT day, e, dev, lang, n FROM counts WHERE day >= ? ORDER BY day', day).toArray(); }
}

/* Nothing else may be exported from this module: the Workers runtime
   takes every named export as a handler or a class and refuses to start
   on anything else (measured: an exported constant here failed wrangler
   dev, while `wrangler deploy --dry-run` passed it). */
