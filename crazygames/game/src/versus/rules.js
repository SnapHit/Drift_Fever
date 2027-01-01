/* RACING ANOTHER PERSON: what the phones and the race's room say to each
   other, and the rules the room decides by (briefs/VERSUS.md, 24
   December 2026). Shared by the game and the site's Worker
   (worker/races.js), so the two read every message and every finish the
   same way. Pure: no page, no storage, nothing about the physics.

   THE ROOM ALONE SAYS WHO WON. A phone claims the moment its car crossed
   the line, on the room's clock; the room checks the claim against when
   it came and the places that phone had been sending, waits a short,
   bounded time for the other's claim, and speaks once. Both phones show
   what it said and nothing else.

   A LINE THAT STALLS AT THE LINE. Phones lose the network for a second or
   five, and nothing they said meanwhile is lost: it comes late, all at
   once, or again on a new socket. So the room remembers when each phone
   last fell quiet and how late its words were running before that, and
   believes a finish claimed as far back as that silence began. A phone
   that was talking all along gets no such credit, and what either claims
   is held to the last place it sent short of the line (readClaim).

   A place (POSE) is sent about ten times a second while a race is on,
   and says how far into the run the car is as well as where it is, so
   the place and the gap are read from progress on the shared clock and
   never from the picture.

   Phone to room: one JSON text, the hello, then binary:
     POSE   26 bytes: type, race clock ms (uint32), x and z cm (int32),
            heading (1/65536 of a turn), velocity x and z cm/s (int16),
            metres into the run in cm (uint32), slide (1/256 turn, int8),
            steer (int8), flags
     SYNC   9 bytes: type, the phone's clock (float64); answered with the
            same and the room's clock, 17 bytes
     READY  2 bytes: type, the race's number (the track is built and
            drawn, the page is on the screen)
     FIN    6 bytes: type, the race's number, race clock in tenths of a
            ms (uint32)
     AGAIN, BYE, AWAY, BACK  1 byte; REACT + n  1 byte
   and to the place people are found: SEEK (1 byte; 2 with a 1 when a run
   has ended, so that whoever went by meanwhile may be offered again),
   STOP, and YES, NO and LATER with the other's number (3 bytes)
   Room to phone: JSON text ({t: 'hi', 'no', 'seat', 'go', 'off', 'out',
   'verdict', 'home', 'again', 'next', 'end'}), POSE and REACT as sent
   (they can only be the other's), SYNC. */
export const VS = {
  REV: 1,                 // it must go up when a track of the set, its laps, the car or the boost changes, so two builds never race each other; recorded runs from before are then not raced, so such a change needs the author's word at the time (1 January 2027; tools/keep.js stops the deploy)
  TALK: 2,                // the messages below, between a phone and the room: raise it when one is added or changed, and two builds that would misunderstand each other are told so. 2: the track is chosen (25 December 2026)
  RACE: '/live/race', FIND: '/live/find', RUN: '/live/run',
  /* a race's code: 10 of 32 letters and figures, 50 bits, made by the phone that asks for the race (so the share sheet can open in the same tap) */
  CODE: 10,
  /* the room's limits, which bound the cost */
  RACES_MAX: 500,         // races open at once. One nobody is in is asleep and costs nothing, so there is room for a script that makes them and goes
  RACES_DAY: 3000,        // and opened in a day: a race writes about 16 rows, so a flood of them cannot spend the free day's 100,000, which the other game shares
  DAY_SECS: 60000,        // seconds of racing in a day, all races together: a race keeps its object awake, and the free plan's day (13,000 GB-s, shared with the stunt park and the other game) is 104,000 s of that. A thousand races of a minute. Raise it with the account's plan
  RUNS_MAX: 40,           // races two people may have one after another in one room
  LIFE_MS: 7200000,       // and no room lives longer than this
  OFFS_MAX: 20,           // starts called off, one after another, before the room gives up
  FIND_MAX: 1000,         // pages listening for calls or waiting for a race at once
  CALL_GAP_MS: 60000,     // one player's calls to everybody
  CALLS_GAP_MS: 6000,     // and everybody's: a call is up twelve seconds, and forty names from one script are not forty calls
  FIND_STALE_MS: 110000,  // one that has sent nothing for this long, not even a ping (every 50 s), has gone without a word: it is offered to nobody
  HELLO_MAX: 260,         // bytes in the hello, the only text a phone sends
  MSG_MAX: 64,            // and in anything else
  RATE: 30,               // messages a second for as long as one likes: twelve is a race's own rate
  BURST: 160,             // and this many at once, or the socket closes: a phone back in touch says all it was holding back
  REACT_GAP: 1500,        // ms between one player's reactions
  /* the clock */
  LEAD: 5200,             // ms from the room's GO to the start: the count of three, and room for a slow phone to hear of it. For a rematch and for two who met through the finder
  LEAD_FIRST: 7600,       // and for the first race with a friend, whose host may be out on the track: a word first, then the grid
  /* waiting */
  WAIT_MS: 1800000,       // a race nobody has joined is kept this long after its host was last here (30 minutes)
  AGAIN_MS: 120000,       // after a race the two seats are kept this long for a rematch, and for a phone that dropped out at the line to hear who won
  MEET_MS: 20000,         // two who met through the finder, and two who want a rematch, are both on that screen: one who is not on the grid by then is not coming
  STAND_IN_MS: 4000,      // a friend who opened the link and has been away this long gives up the seat to whoever opens it next: most often the same person, in the browser instead of the messaging app
  /* dropouts, during a race */
  KEEP_MS: 10000,         // a player gone this long has lost
  KEEP_CUT_MS: 20000,     // but this long when it was the room that restarted, and then nobody has lost
  TALK_MS: 500,           // a phone not heard from for this long has gone quiet
  SPELL_MS: 3000,         // silences closer together than this are one spell of trouble
  /* the finish */
  EARLY_MS: 250,          // a claim may be this far ahead of the room's own clock (the error of the two clocks)
  LATE_MS: 1000,          // and this far behind it, or behind the moment the phone fell quiet; more for a line whose every word is late, up to
  LATE_MAX_MS: 2500,
  SPEED_MAX: 85,          // m/s: no car of this mode goes faster (it does 60 on the longest straight), so a car this far from the line at one moment cannot have crossed before another
  HOLD_MS: 1500,          // how long the room waits for the other's claim before it speaks
  HOLD_GONE_MS: 7000,     // and when the other phone has fallen quiet and could still have been first, from when it was last heard: six seconds without a network at the line still end in the right winner
  HOME_MS: 25000,         // the other has this long to get home once the first is
  RACE_MS: 180000,        // no race lasts longer
  PHOTO_MS: 150,          // a margin under this is a photo finish: about a car's length, and what the picture can still be wrong about on an ordinary connection (test/versus/race.js, part A)
};

export const VMSG = { POSE: 1, SYNC: 2, READY: 3, FIN: 4, AGAIN: 5, BYE: 6, AWAY: 7, BACK: 8, SEEK: 9, STOP: 10, YES: 11, NO: 12, LATER: 13, TRACK: 14, REACT: 0x10 };
export const VPOSE_BYTES = 26;
export const VFLAG = { SLIDING: 1, BRAKING: 2, DRIFTING: 4, SPINNING: 8, BOOST: 16, HANDBRAKE: 32 };

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', TURN = Math.PI * 2;   // no I, O, 0 or 1
export const isCode = s => typeof s === 'string' && s.length === VS.CODE && [...s].every(c => ALPHA.includes(c));
export const readCode = s => { const c = String(s || '').toUpperCase(); return isCode(c) ? c : null; };
/* rnd: fills a Uint8Array with random bytes (crypto.getRandomValues) */
export function makeCode(rnd) { const a = new Uint8Array(VS.CODE); rnd(a); return Array.from(a, v => ALPHA[v & 31]).join(''); }

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
export function encodeVPose(p, t) {
  const b = new Uint8Array(VPOSE_BYTES), v = new DataView(b.buffer);
  b[0] = VMSG.POSE;
  v.setUint32(1, int(t, 0, 4e9), true); v.setInt32(5, int(p.x * 100, -2e9, 2e9), true); v.setInt32(9, int(p.z * 100, -2e9, 2e9), true);
  v.setUint16(13, Math.round((((p.yaw % TURN) + TURN) % TURN) / TURN * 65536) & 65535, true);
  v.setInt16(15, int(p.vx * 100, -32767, 32767), true); v.setInt16(17, int(p.vz * 100, -32767, 32767), true);
  v.setUint32(19, int(p.dist * 100, 0, 4e9), true);
  v.setInt8(23, int((p.slip || 0) / TURN * 256, -127, 127)); v.setInt8(24, int((p.steer || 0) * 127, -127, 127)); b[25] = p.flags & 255;
  return b;
}
export function decodeVPose(b) {
  if (!b || b.length !== VPOSE_BYTES || b[0] !== VMSG.POSE) return null;
  const v = new DataView(b.buffer, b.byteOffset, VPOSE_BYTES);
  return { t: v.getUint32(1, true), x: v.getInt32(5, true) / 100, z: v.getInt32(9, true) / 100, yaw: v.getUint16(13, true) / 65536 * TURN, vx: v.getInt16(15, true) / 100, vz: v.getInt16(17, true) / 100, dist: v.getUint32(19, true) / 100, slip: v.getInt8(23) / 256 * TURN, steer: v.getInt8(24) / 127, flags: b[25] };
}
export function encodeSync(c, s) { const b = new Uint8Array(s === undefined ? 9 : 17), v = new DataView(b.buffer); b[0] = VMSG.SYNC; v.setFloat64(1, c, true); if (s !== undefined) v.setFloat64(9, s, true); return b; }
export function decodeSync(b) { if (!b || b[0] !== VMSG.SYNC || (b.length !== 9 && b.length !== 17)) return null; const v = new DataView(b.buffer, b.byteOffset, b.length); return { c: v.getFloat64(1, true), s: b.length === 17 ? v.getFloat64(9, true) : null }; }
export function encodeFin(n, ms) { const b = new Uint8Array(6); b[0] = VMSG.FIN; b[1] = n & 255; new DataView(b.buffer).setUint32(2, int(ms * 10, 0, 4e9), true); return b; }
export function decodeFin(b) { return b && b.length === 6 && b[0] === VMSG.FIN ? { n: b[1], ms: new DataView(b.buffer, b.byteOffset, 6).getUint32(2, true) / 10 } : null; }

/* the hello, checked: { v, key, look, page, turn, token, track } or null. track: the one this player wants the race on, a number of the set, or null (the room says whether it is theirs to choose). page: when that page joined this race, by its own clock (8 letters and figures, base 36, so the later is the greater), which tells the same page back on a new socket from the same player in another window, and the newer of two windows from the older; turn: which of that page's sockets this is, counted up, as the greeting of one held up on a stalled line can come after its successor's. Everything a phone sends is untrusted */
export function readHello(text, KEY) {
  if (typeof text !== 'string' || text.length > VS.HELLO_MAX) return null;
  let m = null; try { m = JSON.parse(text); } catch (e) { return null; }
  if (!m || m.t !== 'hello' || typeof m.key !== 'string' || !KEY.test(m.key)) return null;
  const look = Array.isArray(m.look) ? m.look.slice(0, 5).map(x => (Number.isInteger(x) && x >= 0 && x <= 63 ? x : 0)) : [];
  while (look.length < 5) look.push(0);
  return { v: m.v, key: m.key, look, page: typeof m.page === 'string' && /^[a-z0-9]{8}$/.test(m.page) ? m.page : '', turn: Number.isInteger(m.turn) && m.turn > 0 && m.turn < 1e6 ? m.turn : 0, token: typeof m.token === 'string' && /^[a-f0-9]{32}$/.test(m.token) ? m.token : null, track: Number.isInteger(m.track) && m.track >= 0 && m.track < 64 ? m.track : null };
}

/* THE FINISH ---------------------------------------------------------- */
/* The earliest a car could have crossed, from its last place short of the line: { t (ms on the race clock), dist (m) } and the run's metres */
export const earliest = (pose, metres) => pose ? pose.t + Math.max(0, metres - pose.dist) / VS.SPEED_MAX * 1000 : 0;
/* Is place p possible after place was (or after the start)? One that is not is no evidence */
export const follows = (was, p) => { const t0 = was ? was.t : 0, d0 = was ? was.dist : 0; return p.t > t0 && p.dist - d0 <= (p.t - t0) / 1000 * VS.SPEED_MAX + 12; };   // 12 m: put back on the road
/* A claimed finish, checked. ms: the claim; el: the race clock now, on the room's own clock; pose: the last place that phone sent short of the line; metres: the run's; floor: the quickest the track can be driven, ms; since: the race ms its words may have been held up from (el for a phone that was talking all along, else when it fell quiet); lag: how late its last place came, ms.
   Returns { ms, ok }. A claim that cannot be true is not thrown away, or a phone with a broken clock would never get home: it counts from the earliest it can have been, which no false claim can better; one from the future counts from when it came. But a phone whose own last place is still short of the line by more than any car could have come since is not home: ms is null. */
export function readClaim(ms, el, pose, metres, floor, since, lag) {
  const late = Math.max(VS.LATE_MS, Math.min(VS.LATE_MAX_MS, (lag || 0) + 400)), first = Math.max(floor, Math.min(since === undefined ? el : since, el) - late, earliest(pose, metres) - 1);
  const said = Number.isFinite(ms) && ms <= el + VS.EARLY_MS ? ms : el;
  if (earliest(pose, metres) > el + 2 * VS.EARLY_MS) return { ms: null, ok: false };
  return { ms: Math.round(Math.max(first, said)), ok: said === ms && ms >= first };
}
/* With one home at `first` ms, can the other still turn out to have been home before it? other: { ms (its claim, or null), out, pose } */
export function stillOpen(first, other, metres) {
  if (other.ms !== null || other.out) return false;
  const p = other.pose;
  if (!p) return true;
  if (p.t >= first) return false;                        // a place sent after that moment, short of the line
  return earliest(p, metres) <= first;                   // and no car covers the rest in time
}
/* Who won: seats is [{ ms, out }, { ms, out }]; out: null, 'left' (gone, or gave up), 'late' (never got home), 'cut' (lost with the room's own restart). Returns { win: 0, 1, -1 (a dead heat) or -2 (called off), why, margin (ms, or null), photo } or null while nobody is home */
export function decide(seats) {
  const [a, b] = seats, A = a.ms !== null && !a.out, B = b.ms !== null && !b.out;
  if (A && B) { const m = Math.abs(a.ms - b.ms); return { win: m === 0 ? -1 : a.ms < b.ms ? 0 : 1, why: 'line', margin: m, photo: m < VS.PHOTO_MS }; }
  if (!A && !B) return a.out && b.out ? { win: -2, why: 'off', margin: null, photo: false } : null;
  const w = A ? 0 : 1, other = seats[1 - w];
  if (other.out === 'cut') return { win: -2, why: 'cut', margin: null, photo: false };
  return { win: w, why: other.out === 'left' ? 'left' : 'line', margin: null, photo: false };   // the other still on the road, or never home, was beaten to the line
}
