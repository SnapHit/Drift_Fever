/* THE LIVE PARK'S CONNECTION (briefs/PARK-LIVE.md). Plain logic and a
   WebSocket, no drawing and no three.js, so the game (live/ui.js) and the
   probes' scripted Node clients run the very same code.

   Nothing about the player's own car waits on this: the game hands it
   the car's pose every frame and it decides what to send. Others are
   drawn INTERP_MS (plus what their jitter asks for) in the past, from
   their own clock, interpolated between their poses; past the newest
   they carry on along their last velocity for EXTRAP_MS, then stand.

   Solo is always the fallback. Rooms shut, full, unreachable, or the
   device offline: the state is 'solo', nothing is shown, and it asks
   again after RETRY_SHUT_MS. A connection that had been open and drops
   (every deploy restarts every room) reconnects by itself, quietly, to
   the same room when it can: the cars already drawn stay put meanwhile,
   and nobody is said to have left or joined for it. */
import { LIVE, MSG, FLAG, REACTIONS, encodePose, decodePose, encodeLook, lookParam } from './protocol.js';
import { nameFor } from './names.js';

/* o: { origin ('https://driftfever.com'), name, look [5], code (a friend's room, or null),
        WebSocket, fetch, now () => ms, onEvent (ev) => {}, online () => bool, setTimeout, clearTimeout } */
export function createLive(o) {
  const WS = o.WebSocket || (typeof WebSocket !== 'undefined' ? WebSocket : null);
  const get = o.fetch || (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null);
  const now = o.now || (() => performance.now());
  const later = o.setTimeout || setTimeout.bind(globalThis), cancel = o.clearTimeout || clearTimeout.bind(globalThis);
  const emit = ev => { try { if (o.onEvent) o.onEvent(ev); } catch (e) { /* a listener's fault is not the connection's */ } };
  const S = {
    state: 'off',          // off, connecting, live, solo (shut, full, unreachable or offline), retry (dropped, coming back)
    want: false, code: o.code || null, id: 0,
    name: nameFor(o.name), look: (o.look || [0, 0, 0, 0, 0]).slice(0, 5),
    others: new Map(),     // id -> other
    mutedNames: new Set(), // muted for the visit, by name, so a mute outlives a reconnect's new ids
    sent: { poses: 0, horns: 0, reacts: 0, looks: 0, pings: 0, bytes: 0, msgs: 0 }, got: { msgs: 0, bytes: 0 },
    lastSend: -1e9, lastAny: -1e9, lastHorn: -1e9, lastReact: -1e9, lastLook: -1e9, lookDue: false, lastQ: null,
    tries: 0, opened: false, ws: null, timer: null, lookTimer: null, startedAt: 0, liveMs: 0, liveFrom: 0,
    before: null,          // the names in the room when the connection dropped, to say nothing about the reconnect
    quiet: new Map(),      // name -> until when a name not yet back after a drop may return without a word
  };
  const othersCount = () => S.others.size;

  function clearTimer() { if (S.timer) { cancel(S.timer); S.timer = null; } }
  function retry(ms) { clearTimer(); if (!S.want) return; S.timer = later(() => { S.timer = null; connect(); }, ms); }

  async function connect() {
    if (!S.want || !WS || !get) { S.state = S.want ? 'solo' : 'off'; return; }
    if (o.online && !o.online()) { setState('solo'); retry(LIVE.RETRY_SHUT_MS); return; }
    setState(S.opened ? 'retry' : 'connecting');
    let open = false;
    for (let k = 0; k < 2; k++) {   // a request that fails outright (not an answer) is asked once more a second later: a stale connection, not the rooms
      try { const r = await get(o.origin + '/live/health', { cache: 'no-store' }); const j = r.ok ? await r.json() : null; open = !!(j && j.open); break; }
      catch (e) { open = false; if (k === 0) { await new Promise(res => later(res, 1000)); if (!S.want) return; } }
    }
    if (!S.want) return;
    if (!open && S.opened) { setState('retry'); retry(backoff()); return; }   // had been live: the room is restarting (a deploy), so ask again soon
    if (!open) { setState('solo'); retry(LIVE.RETRY_SHUT_MS); return; }
    const u = o.origin.replace(/^http/, 'ws') + '/live/join?name=' + encodeURIComponent(S.name) + '&look=' + lookParam(S.look) + (S.code ? '&room=' + encodeURIComponent(S.code) : '');
    let ws;
    try { ws = new WS(u); } catch (e) { setState('solo'); retry(LIVE.RETRY_SHUT_MS); return; }
    ws.binaryType = 'arraybuffer';
    S.ws = ws;
    let hello = false;
    ws.onmessage = e => {
      if (ws !== S.ws) return;
      S.got.msgs++;
      if (typeof e.data === 'string') { S.got.bytes += e.data.length; if (e.data !== 'pong') { let m = null; try { m = JSON.parse(e.data); } catch (er) { m = null; } if (m) { if (m.t === 'hi') hello = true; control(m); } } return; }
      const b = new Uint8Array(e.data); S.got.bytes += b.length;
      binary(b);
    };
    ws.onclose = () => {
      if (ws !== S.ws) return;   // also the guard that runs this once when onerror called it first
      S.ws = null;
      if (S.state === 'live') { S.liveMs += now() - S.liveFrom; S.before = new Set([...S.others.values()].map(x => x.name)); }
      if (!S.want) { setState('off'); return; }
      if (hello) { S.opened = true; S.tries = 0; }
      const wait = hello || S.opened ? backoff() : LIVE.RETRY_SHUT_MS;
      if (!hello && !S.opened) setState('solo'); else setState('retry');
      retry(wait);
    };
    ws.onerror = () => { if (ws.readyState !== 1 && ws === S.ws) { const f = ws.onclose; try { ws.close(); } catch (er) { /* never opened */ } f(); } };   // a browser follows with onclose; Node's WebSocket does not for a refused upgrade, so the close is run here (once: onclose then finds S.ws moved on)
  }

  /* the wait before the next try after a connection that had been live: growing, and spread so a restarted room is not asked by everyone at once */
  function backoff() { return LIVE.RETRY_MS[Math.min(S.tries++, LIVE.RETRY_MS.length - 1)] * (0.6 + 0.8 * Math.random()); }
  function setState(s) { if (S.state === s) return; S.state = s; emit({ type: 'state', state: s }); }

  function control(m) {
    if (m.t === 'hi') {
      const was = S.before; S.before = null;
      const old = S.others; S.others = new Map();
      S.id = m.id; S.code = m.code; if (m.name !== S.name) { S.name = m.name; emit({ type: 'name', name: m.name }); }
      for (const p of m.players || []) {
        const x = other(p);
        for (const q of old.values()) if (q.name === p.name && q.buf.length) { x.carry = q.buf[q.buf.length - 1]; break; }   // a reconnect: the car stays where it was until it sends again
        if (was && !was.has(p.name)) emit({ type: 'join', id: p.id, name: p.name });
      }
      /* after a drop, the others come back one by one as their own phones reconnect: anyone who was here and is not yet back has LIVE.QUIET_MS to return before being said to have left, and says nothing on returning inside it */
      if (was) for (const n of was) if (![...S.others.values()].some(x => x.name === n)) S.quiet.set(n, now() + LIVE.QUIET_MS);
      S.liveFrom = now(); S.opened = true;
      setState('live'); emit({ type: 'count', count: othersCount() + 1 });
      if (S.lookDue) sendLook();
    } else if (m.t === 'join') {
      if (m.id === S.id) return;
      other(m);
      if (S.quiet.has(m.name)) S.quiet.delete(m.name); else emit({ type: 'join', id: m.id, name: m.name });
      emit({ type: 'count', count: othersCount() + 1 });
    } else if (m.t === 'left') {
      const x = S.others.get(m.id); if (!x) return;
      S.others.delete(m.id); emit({ type: 'left', id: m.id, name: x.name }); emit({ type: 'count', count: othersCount() + 1 });
    } else if (m.t === 'look') {
      if (m.id === S.id) { if (m.name !== S.name) { S.name = m.name; emit({ type: 'name', name: m.name }); } return; }
      const x = S.others.get(m.id); if (!x) return;
      const was = x.name; x.name = m.name; x.look = m.look; x.lookN++;
      emit({ type: 'look', id: m.id, name: m.name, was });
    }
  }
  function other(p) {
    const x = { id: p.id, name: p.name, look: p.look || [0, 0, 0, 0, 0], lookN: 0, buf: [], off: null, jit: 0, gap: LIVE.SEND_MS, lastT: null, lastRecv: -1e9, carry: null, horn: -1e9, react: null, reactAt: -1e9 };
    S.others.set(p.id, x);
    return x;
  }
  function binary(b) {
    const type = b[0], id = b[1], x = S.others.get(id);
    if (!x) return;
    if (type === MSG.POSE && b.length === 18) {
      const p = decodePose(b, 2), t = now();
      /* the sender's clock, unwrapped from 16 bits */
      let T;
      if (x.lastT === null) T = p.t;
      else { let d = (p.t - (x.lastT & 65535) + 65536) % 65536; if (d > 32768) d -= 65536; T = x.lastT + d; }
      if (x.lastT !== null && T <= x.lastT) return;   // out of order or repeated: never on one socket, but cheap to refuse
      if (x.lastT !== null) x.gap += (Math.min(400, T - x.lastT) - x.gap) * 0.1;
      x.lastT = T;
      /* the offset from the sender's clock to ours: the least seen (the fastest a pose has come), creeping up slowly so a slower route is followed */
      const off = t - T;
      x.off = x.off === null ? off : Math.min(x.off + Math.max(0, t - x.lastRecv) * 0.0005, off);
      x.jit += (Math.max(0, off - x.off) - x.jit) * 0.1;
      x.lastRecv = t;
      p.t = T;
      x.buf.push(p);
      if (x.buf.length > 24) x.buf.shift();
      x.carry = null;
    } else if (type === MSG.HORN && b.length === 2) {
      x.horn = now();
      if (!muted(x)) emit({ type: 'horn', id, name: x.name });
    } else if (type >= MSG.REACT && type < MSG.REACT + REACTIONS.length && b.length === 2) {
      x.react = type - MSG.REACT; x.reactAt = now();
      if (!muted(x)) emit({ type: 'react', id, name: x.name, n: x.react });
    }
  }
  const muted = x => S.mutedNames.has(x.name);

  function send(data) {
    const ws = S.ws;
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(data); } catch (e) { return false; }
    S.sent.msgs++; S.sent.bytes += typeof data === 'string' ? data.length : data.length;
    S.lastAny = now();
    return true;
  }
  function sendLook() {
    const t = now();
    if (t - S.lastLook < LIVE.LOOK_GAP) { S.lookDue = true; if (!S.lookTimer) S.lookTimer = later(() => { S.lookTimer = null; if (S.lookDue) sendLook(); }, LIVE.LOOK_GAP - (t - S.lastLook) + 20); return; }
    if (S.state !== 'live') { S.lookDue = true; return; }
    S.lookDue = false; S.lastLook = t;
    if (send(encodeLook(S.look, S.name))) S.sent.looks++;
  }

  /* the pose to send, quantised as it travels, to tell a meaningful change from none */
  function quant(c) { return [Math.round(c.x * 100), Math.round(c.z * 100), Math.round(c.yaw / (Math.PI * 2) * 256) & 255, Math.round(c.speed * 10), c.flags]; }
  function changed(a, b) { if (!a || !b) return true; return Math.abs(a[0] - b[0]) > 2 || Math.abs(a[1] - b[1]) > 2 || a[2] !== b[2] || Math.abs(a[3] - b[3]) > 1 || a[4] !== b[4]; }

  /* sample an other at our time t: interpolated, carried on, or standing */
  function sample(x, t) {
    const B = x.buf;
    if (!B.length) return x.carry ? Object.assign({ vx: 0, vz: 0, stale: true }, x.carry) : null;
    if (t - x.lastRecv > LIVE.DROP_MS) return null;
    const delay = Math.min(LIVE.INTERP_MAX, Math.max(LIVE.INTERP_MS, Math.min(150, x.gap) + 2 * x.jit));
    const T = t - x.off - delay;
    const n = B.length, last = B[n - 1];
    let p, vx = 0, vz = 0;
    if (T >= last.t) {
      const prev = n > 1 ? B[n - 2] : null, span = prev ? last.t - prev.t : 0;
      if (prev && span >= 40 && span <= 500) { vx = (last.x - prev.x) / span; vz = (last.z - prev.z) / span; }
      else { vx = -Math.sin(last.yaw) * last.speed / 1000; vz = -Math.cos(last.yaw) * last.speed / 1000; }
      const k = Math.min(T - last.t, LIVE.EXTRAP_MS);
      p = Object.assign({}, last, { x: last.x + vx * k, z: last.z + vz * k, ahead: T - last.t });
      if (T - last.t > LIVE.EXTRAP_MS) { vx = 0; vz = 0; }
    } else if (T <= B[0].t) p = Object.assign({}, B[0]);
    else {
      let i = n - 2; while (i > 0 && B[i].t > T) i--;
      const a = B[i], b = B[i + 1], k = (T - a.t) / (b.t - a.t);
      let dy = b.yaw - a.yaw; if (dy > Math.PI) dy -= Math.PI * 2; else if (dy < -Math.PI) dy += Math.PI * 2;
      p = { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: a.yaw + dy * k, speed: a.speed + (b.speed - a.speed) * k, slip: a.slip + (b.slip - a.slip) * k, steer: a.steer + (b.steer - a.steer) * k, flags: k < 0.5 ? a.flags : b.flags, t: T };
      vx = (b.x - a.x) / Math.max(1, b.t - a.t); vz = (b.z - a.z) / Math.max(1, b.t - a.t);
    }
    p.vx = vx * 1000; p.vz = vz * 1000; p.delay = delay;
    return p;
  }

  return {
    S,
    get state() { return S.state; }, get code() { return S.code; }, get name() { return S.name; }, get id() { return S.id; },
    get count() { return S.state === 'live' ? othersCount() + 1 : 0; },
    start(code) { if (code) S.code = code; if (S.want) return; S.want = true; S.opened = false; S.tries = 0; S.startedAt = now(); connect(); },
    stop() {
      S.want = false; clearTimer(); if (S.lookTimer) { cancel(S.lookTimer); S.lookTimer = null; }
      if (S.state === 'live') S.liveMs += now() - S.liveFrom;
      const ws = S.ws; S.ws = null; if (ws) { try { ws.close(1000, 'bye'); } catch (e) { /* closed */ } }
      S.others.clear(); S.before = null; S.quiet.clear(); S.opened = false; setState('off');
    },
    /* every frame: the player's car { x, z, yaw, speed, slip, steer, flags }; sends what is due */
    tick(c) {
      if (S.state !== 'live') return;
      const t = now();
      if (S.quiet.size) for (const [n, until] of S.quiet) if (t > until) { S.quiet.delete(n); emit({ type: 'left', id: 0, name: n }); }
      if (othersCount() > 0) {
        const q = quant(c), due = t - S.lastSend >= LIVE.SEND_MS, ch = changed(q, S.lastQ);
        if (due && (ch || t - S.lastSend >= LIVE.STILL_MS)) { if (send(encodePose(c, t))) { S.sent.poses++; S.lastSend = t; S.lastQ = q; } }
      } else S.lastQ = null;   // alone: nothing to send, and the first pose once someone comes is sent at once
      if (t - S.lastAny >= LIVE.PING_MS) { if (send('ping')) S.sent.pings++; }
    },
    /* the horn and the reactions: false when spaced too close (the room spaces them too) */
    horn() { const t = now(); if (S.state !== 'live' || t - S.lastHorn < LIVE.HORN_GAP) return false; S.lastHorn = t; if (send(new Uint8Array([MSG.HORN]))) S.sent.horns++; return true; },
    react(n) { const t = now(); if (S.state !== 'live' || !(n >= 0 && n < REACTIONS.length) || t - S.lastReact < LIVE.REACT_GAP) return false; S.lastReact = t; if (send(new Uint8Array([MSG.REACT + n]))) S.sent.reacts++; return true; },
    /* silent: before a connection, the name and look simply go in the join address */
    setIdentity(name, look, silent) {
      const n = nameFor(name), l = (look || S.look).slice(0, 5);
      if (n === S.name && l.join('.') === S.look.join('.')) return;
      S.name = n; S.look = l;
      if (!silent) sendLook();
    },
    mute(name, on) { if (on) S.mutedNames.add(name); else S.mutedNames.delete(name); },
    muted: name => S.mutedNames.has(name),
    /* every other car to draw now: { id, name, look, lookN, muted, x, z, yaw, speed, slip, steer, flags, vx, vz, horn, react, reactAt } */
    others(t) {
      const out = [], tt = t === undefined ? now() : t;
      for (const x of S.others.values()) {
        const p = sample(x, tt);
        if (!p) continue;
        p.id = x.id; p.name = x.name; p.look = x.look; p.lookN = x.lookN; p.muted = muted(x); p.horn = x.horn; p.react = x.react; p.reactAt = x.reactAt;
        out.push(p);
      }
      return out;
    },
    roster() { return [...S.others.values()].map(x => ({ id: x.id, name: x.name, muted: muted(x) })); },
  };
}

/* the flags a pose carries, from the player's car as the physics has it */
export function poseFlags(c) {
  return (c.rearSlide >= 0.9 || c.hb > 0.5 || c.spinning || c.drifting ? FLAG.SLIDING : 0) | (c.brake > 0.1 || c.hb > 0.5 ? FLAG.BRAKING : 0)
    | (c.drifting ? FLAG.DRIFTING : 0) | (c.spinning ? FLAG.SPINNING : 0) | (c.boost > 0 ? FLAG.BOOST : 0) | (c.hb > 0.5 ? FLAG.HANDBRAKE : 0);
}
