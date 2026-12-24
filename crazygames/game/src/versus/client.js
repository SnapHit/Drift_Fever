/* THE PHONE'S SIDE OF A RACE WITH ANOTHER PERSON (briefs/VERSUS.md).
   Plain logic and a WebSocket, no drawing and no three.js, so the game
   (versus/mode.js) and the probes' scripted Node players run the very
   same code. Two connections, never both at work: a race's room
   (createRace) and the place people are found (createFind). The messages
   are versus/rules.js, the rooms worker/races.js.

   ONE CLOCK. The phone asks the room the time several times as it joins
   and again before each start, and keeps the answer that came back
   quickest: half its round trip is the most it can be wrong. The start
   is an instant on the room's clock, turned into this phone's own clock
   once and then left alone, so a time in the race is one phone's clock
   from beginning to end. A phone that slept in the middle (its own clock
   may have stopped) asks again.

   NOTHING HERE TOUCHES THE PLAYER'S CAR. The game tells it where the car
   is; it never tells the car anything. */
import { VS, VMSG, decodeSync, decodeVPose, encodeFin, encodeSync, encodeVPose } from './rules.js';
import { REACTIONS } from '../live/protocol.js';

const RETRY = [400, 900, 1600, 2500, 4000, 6000];   // ms before each try after a drop, spread a little
const ROUNDS = 8, ROUND_GAP = 90, SEND_MS = 100, PING_MS = 20000, FIND_PING_MS = 50000, OPEN_MS = 9000;

/* what both share: a socket that says hello and comes back by itself. o: { url () => address, hello () => object, WebSocket, now, on (message, sent as an object or bytes), state (word), again () => should it come back, ping: ms of silence before a ping } */
function link(o) {
  const WS = o.WebSocket || WebSocket, L = { ws: null, tries: 0, timer: null, want: false, up: false, lastSent: 0, ping: null };
  const later = (f, ms) => { clearTimeout(L.timer); L.timer = setTimeout(f, ms); };
  function open() {
    if (!L.want) return;
    let ws; try { ws = new WS(o.url()); } catch (e) { drop(null); return; }
    ws.binaryType = 'arraybuffer'; L.ws = ws; L.up = false;
    const slow = setTimeout(() => { if (ws === L.ws && !L.up) { try { ws.close(); } catch (e) { /* never opened */ } drop(ws); } }, OPEN_MS);
    ws.onopen = () => { if (ws !== L.ws) return; try { ws.send(JSON.stringify(o.hello())); } catch (e) { /* closing */ } };
    ws.onmessage = e => { if (ws !== L.ws) return; if (!L.up) { L.up = true; clearTimeout(slow); } if (typeof e.data === 'string') { if (e.data === 'pong') return; let m = null; try { m = JSON.parse(e.data); } catch (x) { m = null; } if (m) { if (m.t === 'hi') L.tries = 0; o.on(m, null); } } else o.on(null, new Uint8Array(e.data)); };
    ws.onclose = () => { clearTimeout(slow); drop(ws); };
    ws.onerror = () => { if (ws === L.ws && ws.readyState !== 1) { clearTimeout(slow); drop(ws); } };
  }
  function drop(ws) {
    if (ws !== L.ws && ws !== null) return;
    L.ws = null; L.up = false;
    if (!L.want) return;
    if (!o.again(L.tries)) { L.want = false; o.state('lost'); return; }
    o.state('retry');
    later(open, RETRY[Math.min(L.tries++, RETRY.length - 1)] * (0.7 + 0.6 * Math.random()));
  }
  L.send = d => { const ws = L.ws; if (!ws || ws.readyState !== 1 || !L.up) return false; try { ws.send(d); L.lastSent = o.now(); return true; } catch (e) { return false; } };
  L.start = () => { if (L.want) return; L.want = true; L.tries = 0; L.ping = setInterval(() => { if (o.now() - L.lastSent > (o.ping || PING_MS)) L.send('ping'); }, 5000); o.state('open'); open(); };
  L.stop = () => { L.want = false; clearTimeout(L.timer); clearInterval(L.ping); const ws = L.ws; L.ws = null; L.up = false; if (ws) { try { ws.close(1000, 'bye'); } catch (e) { /* closed */ } } };
  /* the page is back in view, or the phone back on a network: try now, not at the end of a wait */
  L.nudge = () => { if (L.want && !L.ws) { L.tries = 0; clearTimeout(L.timer); open(); } };
  return L;
}

/* A RACE. o: { origin, code, as ('host', 'match', 'guest'), key, look [5], token, WebSocket, now (the page's performance.now), wall (Date.now), on (event) }
   Events: { type: 'state', state }, 'hi', 'no' (why), 'seat', 'go', 'off', 'out', 'verdict', 'home', 'again', 'next', 'end', 'react' */
export function createRace(o) {
  const now = o.now || (() => performance.now()), wall = o.wall || (() => Date.now());
  const emit = (type, more) => { try { o.on({ type, ...more }); } catch (e) { if (o.fault) o.fault(e); /* a listener's fault is not the race's */ } };
  const S = {
    state: 'off',            // off, open (joining), in, retry (dropped, coming back), lost, over (refused or ended)
    seat: -1, token: o.token || null, code: o.code, kind: null, n: 0, track: 0, why: null,
    seats: [null, null], start: 0, startAt: null, verdict: null, over: false,   // start: the room's clock; startAt: this phone's
    ready: -1, fin: null, away: false, left: false,
    clock: { off: 0, rtt: Infinity, at: -1e9, samples: 0 },
    them: null, sent: { poses: 0, msgs: 0 }, got: 0, lastPose: -1e9, stop: 0,
  };
  const L = link({
    url: () => o.origin.replace(/^http/, 'ws') + VS.RACE + '?code=' + encodeURIComponent(S.code) + '&as=' + o.as,
    hello: () => ({ t: 'hello', v: VS.REV, key: o.key, look: o.look || [0, 0, 0, 0, 0], ...(S.token ? { token: S.token } : {}) }),
    WebSocket: o.WebSocket, now, on: heard,
    state: s => { if (S.state === 'over') return; S.state = s === 'lost' ? 'lost' : S.seat >= 0 && s !== 'open' ? 'retry' : 'open'; emit('state', { state: S.state }); },
    again: tries => S.state !== 'over' && tries < (S.seat >= 0 ? 60 : 4),
  });
  const send = d => { const ok = L.send(d); if (ok) S.sent.msgs++; return ok; };

  /* ---- the clock ---- */
  let rounds = 0, roundTimer = null;
  function measure(n) { rounds = Math.max(rounds, n || ROUNDS); if (!roundTimer) round(); }
  function round() { roundTimer = null; if (rounds <= 0 || S.state !== 'in') { rounds = 0; return; } rounds--; send(encodeSync(now())); roundTimer = setTimeout(round, ROUND_GAP); }
  function timed(m) {
    const t = now(), rtt = t - m.c, C = S.clock;
    if (!(rtt >= 0) || rtt > 20000) return;
    C.samples++;
    /* the quickest round trip is the best answer; an old best is let go after ten minutes, as two clocks drift apart */
    if (rtt <= C.rtt || t - C.at > 600000) { C.off = m.s + rtt / 2 - t; C.rtt = rtt; C.at = t; if (S.start && (S.startAt === null || t < S.startAt - 60 || t < again)) S.startAt = S.start - C.off; }
  }
  /* a page put away may have slept with its own clock stopped: the two clocks of this phone tell */
  let lagWas = wall() - now(), again = -1;   // again: until when the start may be worked out afresh, after a sleep
  function slept() { const l = wall() - now(), d = Math.abs(l - lagWas); lagWas = l; if (d > 200) { S.clock.rtt = Infinity; again = now() + 3000; } return d > 200; }
  /* the race's clock now, ms: under nought before the start. null while there is no start */
  const clock = t => S.startAt === null ? null : (t === undefined ? now() : t) - S.startAt;

  function heard(m, b) {
    S.got++;
    if (b) {
      if (b[0] === VMSG.SYNC) { const s = decodeSync(b); if (s && s.s !== null) timed(s); return; }
      if (b[0] === VMSG.POSE) { const p = decodeVPose(b); if (p && (!S.them || p.t > S.them.t)) { p.at = now(); p.was = S.them; if (p.was) p.was.was = null; S.them = p; } return; }
      if (b.length === 1 && b[0] >= VMSG.REACT && b[0] < VMSG.REACT + REACTIONS.length) emit('react', { n: b[0] - VMSG.REACT });
      return;
    }
    if (m.t === 'hi') {
      const back = S.seat >= 0;
      S.state = 'in'; S.seat = m.seat; S.token = m.token; S.code = m.code; S.kind = m.kind; S.over = !!m.over; S.seats = m.seats;
      if (!back || m.n !== S.n) { S.n = m.n; S.track = m.track; S.fin = back ? null : S.fin; S.them = null; S.ready = -1; }
      S.track = m.track; S.verdict = m.verdict ? result(m.verdict, m.seats.map(s => s && s.ms), m.seats.map(s => s && s.out)) : null;
      begin(m.start);
      measure();
      emit('state', { state: 'in' }); emit('hi', { back });
      if (S.away) send(new Uint8Array([VMSG.AWAY]));
      else if (S.ready === S.n && !S.start) send(new Uint8Array([VMSG.READY, S.n & 255]));
      if (S.fin && S.fin.n === S.n && !m.verdict && m.seats[S.seat].ms === null) send(encodeFin(S.n, S.fin.ms));   // the line was crossed while the room could not be reached
      if (m.verdict) emit('verdict', S.verdict);
    } else if (m.t === 'no') { S.state = 'over'; S.why = m.why; L.stop(); emit('no', { why: m.why }); }
    else if (m.t === 'seat') { S.seats[m.i] = m.left ? null : { ...(S.seats[m.i] || {}), name: m.name, look: m.look, here: m.here, ready: m.ready, again: m.again }; emit('seat', { i: m.i, here: m.here, left: !!m.left, back: !!m.back, name: m.name }); }
    else if (m.t === 'go') { S.track = m.track; S.verdict = null; S.fin = null; S.them = null; S.over = false; begin(m.start); measure(6); emit('go', {}); }
    else if (m.t === 'off') { begin(0); S.ready = -1; emit('off', { why: m.why }); }
    else if (m.t === 'out') { if (S.seats[m.i]) S.seats[m.i].out = m.why; emit('out', { me: m.i === S.seat, why: m.why }); }
    else if (m.t === 'verdict') { S.verdict = result(m, m.ms, m.out); emit('verdict', S.verdict); }
    else if (m.t === 'home') { if (S.verdict) { S.verdict.ms[m.i] = m.ms; if (m.ms === null) S.verdict.out[m.i] = 'late'; const [a, c] = S.verdict.ms; if (a !== null && c !== null) S.verdict.margin = Math.abs(a - c); } emit('home', { me: m.i === S.seat, ms: m.ms }); }
    else if (m.t === 'over') { S.over = true; emit('over', {}); }
    else if (m.t === 'again') { if (S.seats[m.i]) S.seats[m.i].again = true; emit('again', { me: m.i === S.seat }); }
    else if (m.t === 'next') { S.n = m.n; S.track = m.track; S.verdict = null; S.fin = null; S.them = null; S.ready = -1; S.over = false; begin(0); for (const s of S.seats) if (s) { s.again = false; s.ready = false; s.ms = null; s.out = null; } emit('next', {}); }
    else if (m.t === 'end') { S.state = 'over'; S.why = m.why; if (!S.verdict) begin(0); L.stop(); emit('end', { why: m.why }); }
  }
  /* the room's verdict as this player reads it: won is true, false, or null for a dead heat or a race called off */
  function result(v, ms, out) { return { n: v.n, win: v.win, why: v.why, photo: !!v.photo, margin: v.margin, ms: ms.slice(), out: (out || [null, null]).slice(), me: S.seat, won: v.win === S.seat ? true : v.win === 1 - S.seat ? false : null, tie: v.win === -1 }; }
  function begin(start) {
    if (!start) { S.start = 0; S.startAt = null; return; }
    const same = S.start === start && S.startAt !== null;
    slept();
    S.start = start;
    /* once the race is on this phone's own clock carries it; a page only just opened waits for the room's time */
    if (!same) S.startAt = S.clock.samples ? start - S.clock.off : null;
  }

  return {
    S, clock, measure, link: L,
    start() { S.state = 'open'; L.start(); },
    /* gone for good, by the player's own choice */
    leave() { if (S.left) return; S.left = true; send(new Uint8Array([VMSG.BYE])); S.state = 'over'; setTimeout(() => L.stop(), 60); },
    drop() { L.stop(); S.state = 'over'; },   // the page is going; the seat stays for its token
    nudge: () => L.nudge(),
    ready() { S.ready = S.n; if (!S.start && !S.away) { measure(6); send(new Uint8Array([VMSG.READY, S.n & 255])); } },
    /* every frame of a race: { x, z, yaw, vx, vz, dist, slip, steer, flags }, at t on this phone's clock */
    pose(p, t) { if (S.state !== 'in' || S.startAt === null || t < S.startAt || t - S.lastPose < SEND_MS) return; S.lastPose = t; if (send(encodeVPose(p, t - S.startAt))) S.sent.poses++; },
    /* the line, at t ms on the race's clock */
    finish(ms) { if (S.fin) return; S.fin = { n: S.n, ms }; send(encodeFin(S.n, ms)); },
    again() { send(new Uint8Array([VMSG.AGAIN])); },
    react(n) { return n >= 0 && n < REACTIONS.length && send(new Uint8Array([VMSG.REACT + n])); },
    /* the page hidden, and seen again */
    hide() { if (S.away) return; S.away = true; send(new Uint8Array([VMSG.AWAY])); },
    show() { if (!S.away) return; S.away = false; slept(); if (L.up) { send(new Uint8Array([VMSG.BACK])); measure(6); if (S.ready === S.n && !S.start) send(new Uint8Array([VMSG.READY, S.n & 255])); } else L.nudge(); },
  };
}

/* FINDING SOMEBODY. One quiet connection: it hears who wants a race, and says so when this player does. o: { origin, key, WebSocket, now, on }
   Events: 'call' { id, name }, 'gone' { id }, 'offer' { id, name, me, them, ms }, 'yes' { id }, 'no' { id, why }, 'match' { code, name }, 'state' */
export function createFind(o) {
  const now = o.now || (() => performance.now());
  const emit = (type, more) => { try { o.on({ type, ...more }); } catch (e) { if (o.fault) o.fault(e); } };
  const S = { state: 'off', id: 0, name: '', seeking: false, offer: null, calls: new Map() };
  const L = link({
    url: () => o.origin.replace(/^http/, 'ws') + VS.FIND,
    hello: () => ({ t: 'hello', v: VS.REV, key: o.key }),
    WebSocket: o.WebSocket, now,
    on(m) {
      if (!m) return;
      if (m.t === 'hi') { S.state = 'in'; S.id = m.id; S.name = m.name; S.calls.clear(); if (S.offer) { S.offer = null; emit('no', { id: 0, why: 'gone' }); } if (S.seeking) L.send(new Uint8Array([VMSG.SEEK])); emit('state', { state: 'in' }); }
      else if (m.t === 'call') { S.calls.set(m.id, m.name); emit('call', { id: m.id, name: m.name }); }
      else if (m.t === 'gone') { S.calls.delete(m.id); emit('gone', { id: m.id }); }
      else if (m.t === 'offer') { S.offer = { id: m.id, name: m.name, me: m.me, them: m.them, until: now() + m.ms }; emit('offer', { ...S.offer }); }
      else if (m.t === 'yes') { if (S.offer && S.offer.id === m.id) { S.offer.them = true; emit('yes', { id: m.id, name: S.offer.name }); } }
      else if (m.t === 'no') { const was = S.offer; if (was && (was.id === m.id || !m.id)) S.offer = null; emit('no', { id: m.id, why: m.why, name: was ? was.name : S.calls.get(m.id) }); if (S.seeking) L.send(new Uint8Array([VMSG.SEEK])); }
      else if (m.t === 'match') { S.offer = null; S.seeking = false; emit('match', { code: m.code, name: m.name }); }
    },
    state: s => { S.state = s === 'open' ? 'open' : 'retry'; if (s === 'lost') S.state = 'off'; emit('state', { state: S.state }); },
    again: tries => tries < 8,
    ping: FIND_PING_MS,   // a page only listening: often enough that no network drops the line (Cloudflare lets go of a silent one after 100 s), and that is all it ever sends
  });
  const to = (type, id) => L.send(new Uint8Array([type, id & 255, id >> 8]));
  return {
    S, link: L,
    start() { L.start(); }, stop() { L.stop(); S.state = 'off'; S.offer = null; S.seeking = false; S.calls.clear(); },
    seek(on) { if (S.seeking === !!on) return; S.seeking = !!on; L.send(new Uint8Array([on ? VMSG.SEEK : VMSG.STOP])); },
    yes(id) { if (S.offer && S.offer.id === id) S.offer.me = true; return to(VMSG.YES, id); },
    no(id) { if (S.offer && S.offer.id === id) S.offer = null; return to(VMSG.NO, id); },
    nudge: () => L.nudge(),
  };
}
