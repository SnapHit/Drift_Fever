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

   IS THE LINE STILL THERE? A phone that changes from one network to
   another can keep a socket that looks open and carries nothing, for ever,
   and a network that comes back after some seconds can leave the old one
   waiting longer still. So every so often each side of the line is asked
   about: a ping, which Cloudflare answers without waking the room. No
   answer, and a new socket is opened, at once and quickly again while a
   race is on, as the seat is kept for ten seconds.

   ONE SEAT, ONE WINDOW. The room closes a socket with 4001 when the same
   player's newer window takes the seat. The older one then stops and says
   so; it never fights for it.

   NOTHING HERE TOUCHES THE PLAYER'S CAR. The game tells it where the car
   is; it never tells the car anything. */
import { VS, VMSG, decodeSync, decodeVPose, encodeFin, encodeSync, encodeVPose } from './rules.js';
import { REACTIONS } from '../live/protocol.js';

const RETRY = [400, 900, 1600, 2500, 4000, 6000], QUICK = [150, 400, 700, 1000];   // ms before each try after a drop, spread a little; and while a race is on
const ROUNDS = 8, ROUND_GAP = 90, SEND_MS = 100, LOOK_MS = 250, OPEN_MS = 9000, OPEN_QUICK_MS = 3000, STEADY_MS = 8000;
const BEAT = { RACE: { every: 1000, wait: 1800 }, WAIT: { every: 8000, wait: 5000 }, FIND: { every: 50000, wait: 10000 } };   // ms between pings, and how long an answer may take. FIND: often enough that no network drops the line (Cloudflare lets go of a silent one after 100 s), and that is all a page only listening ever sends

/* what both share: a socket that says hello and comes back by itself. o: { url () => address, hello () => object, WebSocket, now, on (message, sent as an object or bytes), state (word), again (tries) => should it come back, beat () => one of BEAT, quick () => a race is on, far () => ms a new line may need where this one is slow } */
function link(o) {
  const WS = o.WebSocket || WebSocket, L = { ws: null, tries: 0, timer: null, want: false, up: false, lastSent: 0, watch: null, looked: 0, asked: 0, pinged: 0, dead: 0, since: 0 };
  const later = (f, ms) => { clearTimeout(L.timer); L.timer = setTimeout(f, ms); };
  function open() {
    if (!L.want) return;
    let ws; try { ws = new WS(o.url()); } catch (e) { drop(null); return; }
    ws.binaryType = 'arraybuffer'; L.ws = ws; L.up = false; L.asked = 0; L.pinged = o.now();
    const slow = setTimeout(() => { if (ws === L.ws && !L.up) { try { ws.close(); } catch (e) { /* never opened */ } drop(ws); } }, o.quick() ? Math.min(OPEN_MS, Math.max(OPEN_QUICK_MS, o.far())) : OPEN_MS);
    ws.onopen = () => { if (ws !== L.ws) return; try { ws.send(JSON.stringify(o.hello())); } catch (e) { /* closing */ } };
    ws.onmessage = e => { if (ws !== L.ws) return; if (!L.up) { L.up = true; clearTimeout(slow); } if (typeof e.data === 'string') { if (e.data === 'pong') { L.asked = 0; return; } let m = null; try { m = JSON.parse(e.data); } catch (x) { m = null; } if (m) { if (m.t === 'hi') L.since = o.now(); o.on(m, null); } } else o.on(null, new Uint8Array(e.data)); };
    ws.onclose = e => { clearTimeout(slow); if (ws === L.ws && e && e.code === 4001) { L.stop(); o.state('moved'); } else drop(ws); };
    ws.onerror = () => { if (ws === L.ws && ws.readyState !== 1) { clearTimeout(slow); drop(ws); } };
  }
  function drop(ws) {
    if (ws !== L.ws && ws !== null) return;
    if (L.up && L.since && o.now() - L.since > STEADY_MS) L.tries = 0;   // only a line that held for a while starts the count of tries again: one that greets and goes would be asked for ever
    L.ws = null; L.up = false; L.since = 0;
    if (!L.want) return;
    if (!o.again(L.tries)) { L.stop(); o.state('lost'); return; }
    o.state('retry');
    const R = o.quick() ? QUICK : RETRY;
    later(open, R[Math.min(L.tries++, R.length - 1)] * (0.7 + 0.6 * Math.random()));
  }
  /* the line looked at. A look that comes late is the page's own doing (a track being built, the page put away), and its answer may be waiting to be read, so the time starts again */
  function look() {
    const at = o.now(), late = at - L.looked > LOOK_MS * 3; L.looked = at;
    if (!L.up) return;
    const B = o.beat();
    if (L.asked && late) L.asked = at;
    else if (L.asked) { if (at - L.asked > B.wait) { const ws = L.ws; L.dead++; try { ws.close(); } catch (e) { /* closed */ } drop(ws); } }
    else if (at - L.pinged > B.every) { L.pinged = L.asked = at; L.send('ping'); }
  }
  L.send = d => { const ws = L.ws; if (!ws || ws.readyState !== 1 || !L.up) return false; try { ws.send(d); L.lastSent = o.now(); return true; } catch (e) { return false; } };
  L.start = () => { if (L.want) return; L.want = true; L.tries = 0; L.looked = o.now(); L.watch = setInterval(look, LOOK_MS); o.state('open'); open(); };
  L.stop = () => { L.want = false; clearTimeout(L.timer); clearInterval(L.watch); const ws = L.ws; L.ws = null; L.up = false; if (ws) { try { ws.close(1000, 'bye'); } catch (e) { /* closed */ } } };
  /* the page is back in view, or the phone back on a network: try now, not at the end of a wait, and ask at once about a line that looks open */
  L.nudge = () => { if (!L.want) return; if (!L.ws) { L.tries = 0; clearTimeout(L.timer); open(); } else if (L.up) { L.asked = 0; L.pinged = -1e9; } };
  return L;
}

/* A RACE. o: { origin, code, as ('host', 'match', 'guest'), key, look [5], token, track (the one to make it on, for a host or two strangers), WebSocket, now (the page's performance.now), wall (Date.now), on (event) }
   Events: { type: 'state', state }, 'hi', 'no' (why; 'moved' when a newer window of this player's has the seat), 'seat', 'go', 'off' (me: by this phone's doing), 'out', 'verdict', 'home', 'again', 'next', 'end', 'react', 'track' (the other has chosen another track) */
export function createRace(o) {
  const now = o.now || (() => performance.now()), wall = o.wall || (() => Date.now());
  const emit = (type, more) => { try { o.on({ type, ...more }); } catch (e) { if (o.fault) o.fault(e); /* a listener's fault is not the race's */ } };
  const S = {
    state: 'off',            // off, open (joining), in, retry (dropped, coming back), lost, over (refused or ended)
    seat: -1, token: o.token || null, code: o.code, kind: null, n: 0, track: Number.isInteger(o.track) ? o.track : 0, why: null,
    seats: [null, null], start: 0, startAt: null, verdict: null, over: false,   // start: the room's clock; startAt: this phone's
    pick: Number.isInteger(o.track) ? o.track : null, after: null,   // pick: the track this player has asked for the first race to be on; after: the one the next race will be on, once either has asked for one
    ready: -1, fin: null, away: false, left: false, wants: -1, names: [null, null],   // wants: the race after which this player asked for another; names: kept after a seat has gone
    clock: { off: 0, rtt: Infinity, at: -1e9, samples: 0 },
    them: null, sent: { poses: 0, msgs: 0 }, got: 0, lastPose: -1e9, turns: 0, would: 255,
  };
  const page = o.page || Math.floor(wall()).toString(36).padStart(8, '0').slice(-8);   // which page this is, for the room to know it again on a new socket, and to know the newer of two (rules.js readHello)
  const racing = () => S.startAt !== null && !S.over;   // from the count until both are home
  const L = link({
    url: () => o.origin.replace(/^http/, 'ws') + VS.RACE + '?code=' + encodeURIComponent(S.code) + '&as=' + o.as,
    hello: () => ({ t: 'hello', v: VS.TALK, key: o.key, look: o.look || [0, 0, 0, 0, 0], page, turn: ++S.turns, ...(S.token ? { token: S.token } : {}), ...(S.pick !== null && !S.n && !S.start ? { track: S.pick } : {}) }),   // the pick said again on every new line, as the room may have slept or been restarted since
    WebSocket: o.WebSocket, now, on: heard,
    state: s => {
      if (S.state === 'over') return;
      if (s === 'moved') { S.state = 'over'; S.why = 'moved'; emit('no', { why: 'moved' }); return; }
      S.state = s === 'lost' ? 'lost' : S.seat >= 0 && s !== 'open' ? 'retry' : 'open'; emit('state', { state: S.state });
    },
    again: tries => S.state !== 'over' && tries < (S.seat >= 0 ? 60 : 4),
    quick: racing, far: () => (Number.isFinite(S.clock.rtt) ? 5 * S.clock.rtt + 500 : 0),   // four times there and back to open one and be greeted
    beat: () => { const B = racing() ? BEAT.RACE : BEAT.WAIT; return { every: B.every, wait: B.wait + 2 * Math.min(1500, S.clock.rtt) }; },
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
      const back = S.seat >= 0, next = back && m.n !== S.n, called = back && !next && !!S.start && !m.start, was = S.seats.map(x => x && x.out), on = S.track;
      S.state = 'in'; S.seat = m.seat; S.token = m.token; S.code = m.code; S.kind = m.kind; S.over = !!m.over; S.track = m.track;
      S.names = m.seats.map((x, i) => (x ? x.name : S.names[i])); S.seats = m.seats.map(x => (x && x.left ? null : x));
      if (!back || next) { S.n = m.n; S.fin = null; S.them = null; S.ready = -1; }
      S.after = Number.isInteger(m.after) ? m.after : null;
      if (back && S.track !== on && !m.start) S.ready = -1;   // another was chosen while the line was down
      S.verdict = m.verdict ? result(m.verdict, m.seats.map(x => x && x.ms), m.seats.map(x => x && x.out)) : null;
      begin(m.start);
      if (S.pick !== null && S.pick !== S.track && S.seat === 0 && S.kind === 'friend' && !S.n && !S.start) { S.track = S.pick; S.ready = -1; send(new Uint8Array([VMSG.TRACK, 0, S.pick])); }   // chosen while this greeting was on its way
      measure();
      emit('state', { state: 'in' }); emit('hi', { back });
      /* what went by while the line was down */
      if (next) emit('next', {});
      else if (called) { S.ready = -1; S.them = null; emit('off', { why: 'away', me: true }); }
      if (back && !m.verdict) m.seats.forEach((x, i) => { if (x && x.out && !was[i]) emit('out', { me: i === S.seat, why: x.out }); });
      if (S.away) send(new Uint8Array([VMSG.AWAY]));
      else if (S.ready === S.n && !S.start) send(new Uint8Array([VMSG.READY, S.n & 255, S.track]));
      if (S.fin && S.fin.n === S.n && m.seats[S.seat].ms === null && !m.seats[S.seat].out) send(encodeFin(S.n, S.fin.ms));   // the line was crossed while the room could not be reached
      if (m.verdict) { emit('verdict', S.verdict); more(); }
    } else if (m.t === 'no') { S.state = 'over'; S.why = m.why; L.stop(); emit('no', { why: m.why }); }
    else if (m.t === 'seat') { if (m.name) S.names[m.i] = m.name; S.seats[m.i] = m.left ? null : { ...(S.seats[m.i] || {}), name: m.name, look: m.look, here: m.here, ready: m.ready, again: m.again }; emit('seat', { i: m.i, here: m.here, left: !!m.left, back: !!m.back, name: m.name }); }
    else if (m.t === 'go') { S.track = m.track; S.verdict = null; S.fin = null; S.them = null; S.over = false; begin(m.start); measure(6); emit('go', {}); }
    else if (m.t === 'off') { begin(0); S.ready = -1; S.them = null; emit('off', { why: m.why, me: m.i === S.seat }); }
    else if (m.t === 'out') { if (S.seats[m.i]) S.seats[m.i].out = m.why; if (S.verdict) S.verdict.out[m.i] = m.why; emit('out', { me: m.i === S.seat, why: m.why }); }
    else if (m.t === 'verdict') { S.verdict = result(m, m.ms, m.out); emit('verdict', S.verdict); more(); }
    else if (m.t === 'home') { if (S.verdict) { S.verdict.ms[m.i] = m.ms; if (m.ms === null) S.verdict.out[m.i] = 'late'; const [a, c] = S.verdict.ms; if (a !== null && c !== null) { S.verdict.margin = Math.abs(a - c); S.verdict.photo = close(S.verdict); } } emit('home', { me: m.i === S.seat, ms: m.ms }); }
    else if (m.t === 'over') { S.over = true; emit('over', {}); }
    else if (m.t === 'again') { if (S.seats[m.i]) S.seats[m.i].again = true; S.after = m.track; emit('again', { me: m.i === S.seat }); }
    else if (m.t === 'track') { if (m.i !== S.seat && !S.start) { S.track = m.track; S.ready = -1; emit('track', {}); } }   // the host has chosen another: this phone is ready again once it has built that one. A host knows their own already, and may have chosen again since
    else if (m.t === 'next') { S.n = m.n; S.track = m.track; S.after = S.pick = null; S.verdict = null; S.fin = null; S.them = null; S.ready = -1; S.over = false; begin(0); for (const s of S.seats) if (s) { s.again = false; s.ready = false; s.ms = null; s.out = null; } emit('next', {}); }
    else if (m.t === 'end') { S.state = 'over'; S.why = m.why; if (!S.verdict) begin(0); L.stop(); emit('end', { why: m.why }); }
  }
  /* a race asked for before the room had said who won this one */
  function more() { if (S.wants === S.n && !(S.seats[S.seat] && S.seats[S.seat].again)) send(new Uint8Array([VMSG.AGAIN, S.would])); }
  /* the room's verdict as this player reads it: won is true, false, or null for a dead heat or a race called off */
  /* a photo finish: the room says so when it has both times; when it could speak on the first alone, the second comes a moment later (25 December 2026: 0.139 s was only "0.14 s behind") */
  const close = v => v.win !== -2 && v.why === 'line' && v.margin !== null && v.margin < VS.PHOTO_MS;
  function result(v, ms, out) { const margin = v.margin === null && ms[0] !== null && ms[1] !== null ? Math.abs(ms[0] - ms[1]) : v.margin; return { n: v.n, win: v.win, why: v.why, photo: !!v.photo || close({ ...v, margin }), margin, ms: ms.slice(), out: (out || [null, null]).slice(), me: S.seat, won: v.win === S.seat ? true : v.win === 1 - S.seat ? false : null, tie: v.win === -1 }; }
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
    /* is it this phone's own line that has gone quiet? Then nothing is said of the other's */
    shaky: () => S.state !== 'in' || (!!L.asked && now() - L.asked > 600),
    ready() { S.ready = S.n; if (!S.start && !S.away) { measure(6); send(new Uint8Array([VMSG.READY, S.n & 255, S.track])); } },   // ready for this track, and no other
    /* the host's other choice, before the first race: both phones build it, and are ready again when they have */
    choose(i) { if (S.seat > 0 || S.n || S.start || S.over || i === S.track) return false; S.pick = S.track = i; S.ready = -1; send(new Uint8Array([VMSG.TRACK, S.n & 255, i])); return true; },
    /* every frame of a race: { x, z, yaw, vx, vz, dist, slip, steer, flags }, at t on this phone's clock */
    pose(p, t) { if (S.state !== 'in' || S.startAt === null || t < S.startAt || t - S.lastPose < SEND_MS) return; S.lastPose = t; if (send(encodeVPose(p, t - S.startAt))) S.sent.poses++; },
    /* the line, at t ms on the race's clock */
    finish(ms) { if (S.fin) return; S.fin = { n: S.n, ms }; send(encodeFin(S.n, ms)); },
    /* another race, on track i if nobody has asked before: the first to ask chooses */
    again(i) { S.wants = S.n; S.would = Number.isInteger(i) ? i : 255; if (S.verdict) more(); },
    react(n) { return n >= 0 && n < REACTIONS.length && send(new Uint8Array([VMSG.REACT + n])); },
    /* the page hidden, and seen again */
    hide() { if (S.away) return; S.away = true; send(new Uint8Array([VMSG.AWAY])); },
    show() { if (!S.away) return; S.away = false; slept(); if (L.up) { send(new Uint8Array([VMSG.BACK])); measure(6); if (S.ready === S.n && !S.start) send(new Uint8Array([VMSG.READY, S.n & 255, S.track])); } L.nudge(); },
  };
}

/* FINDING SOMEBODY. One quiet connection: it hears who wants a race, and says so when this player does. o: { origin, key, WebSocket, now, on }
   Events: 'call' { id, name }, 'gone' { id }, 'offer' { id, name, me, them, ms }, 'yes' { id }, 'no' { id, why }, 'match' { code, name }, 'state' ('lost': it has given up for now) */
export function createFind(o) {
  const now = o.now || (() => performance.now());
  const emit = (type, more) => { try { o.on({ type, ...more }); } catch (e) { if (o.fault) o.fault(e); } };
  const S = { state: 'off', id: 0, name: '', seeking: false, track: 255, offer: null, calls: new Map() };   // track: the one this player would race on (255: any)
  const seek = again => L.send(new Uint8Array([VMSG.SEEK, again ? 1 : 0, S.track]));
  const L = link({
    url: () => o.origin.replace(/^http/, 'ws') + VS.FIND,
    hello: () => ({ t: 'hello', v: VS.TALK, key: o.key }),
    WebSocket: o.WebSocket, now,
    on(m) {
      if (!m) return;
      if (m.t === 'hi') { S.state = 'in'; S.id = m.id; S.name = m.name; S.calls.clear(); if (S.offer) { S.offer = null; emit('no', { id: 0, why: 'gone' }); } if (S.seeking) seek(); emit('state', { state: 'in' }); }
      else if (m.t === 'call') { S.calls.set(m.id, m.name); emit('call', { id: m.id, name: m.name }); }
      else if (m.t === 'gone') { S.calls.delete(m.id); emit('gone', { id: m.id }); }
      else if (m.t === 'offer') { S.offer = { id: m.id, name: m.name, me: m.me, them: m.them, until: now() + m.ms }; emit('offer', { ...S.offer }); }
      else if (m.t === 'yes') { if (S.offer && S.offer.id === m.id) { S.offer.them = true; emit('yes', { id: m.id, name: S.offer.name }); } }
      else if (m.t === 'no') { const was = S.offer; if (was && (was.id === m.id || !m.id)) S.offer = null; emit('no', { id: m.id, why: m.why, name: was ? was.name : S.calls.get(m.id) }); if (S.seeking) seek(); }
      else if (m.t === 'match') { S.offer = null; S.seeking = false; emit('match', { code: m.code, name: m.name, track: m.track }); }
    },
    state: s => { S.state = s === 'open' ? 'open' : s === 'lost' ? 'lost' : 'retry'; emit('state', { state: S.state }); },
    again: tries => tries < 8, quick: () => false, beat: () => BEAT.FIND,
  });
  const to = (type, id) => L.send(new Uint8Array([type, id & 255, id >> 8]));
  return {
    S, link: L,
    start() { L.start(); }, stop() { L.stop(); S.state = 'off'; S.offer = null; S.seeking = false; S.calls.clear(); },
    seek(on, i) { const was = S.track; if (Number.isInteger(i)) S.track = i; if (S.seeking === !!on && (!on || S.track === was)) return; S.seeking = !!on; if (on) seek(); else L.send(new Uint8Array([VMSG.STOP])); },
    yes(id) { if (S.offer && S.offer.id === id) S.offer.me = true; return to(VMSG.YES, id); },
    no(id) { if (S.offer && S.offer.id === id) S.offer = null; return to(VMSG.NO, id); },
    /* an offer whose time ran out: nobody has said no, and it may come again after this run */
    later(id) { if (S.offer && S.offer.id === id) S.offer = null; return to(VMSG.LATER, id); },
    /* asked again at once: one was turned down with the hands free, and there may be another */
    look() { if (S.seeking) seek(); },
    /* a run of this player's has ended: a good moment for whoever went by during it */
    again(i) { if (Number.isInteger(i)) S.track = i; if (S.seeking) seek(true); },
    nudge: () => L.nudge(),
  };
}
