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
   Room to phone: JSON text ({t: 'hi', 'no', 'seat', 'go', 'off', 'out',
   'verdict', 'home', 'again', 'next', 'end'}), POSE and REACT as sent
   (they can only be the other's), SYNC. */
export const VS = {
  REV: 1,                 // raise it when a track of the set, its laps, the car or the boost changes: two builds never race each other, and recorded runs from before are not raced
  RACE: '/live/race', FIND: '/live/find', RUN: '/live/run',
  /* a race's code: 10 of 32 letters and figures, 50 bits, made by the phone that asks for the race (so the share sheet can open in the same tap) */
  CODE: 10,
  /* the room's limits, which bound the cost */
  RACES_MAX: 100,         // races open at once
  FIND_MAX: 400,          // pages listening for calls or waiting for a race at once
  HELLO_MAX: 260,         // bytes in the hello, the only text a phone sends
  MSG_MAX: 64,            // and in anything else
  RATE_MAX: 45,           // messages in one second, or the socket closes
  REACT_GAP: 1500,        // ms between one player's reactions
  /* the clock */
  LEAD: 5200,             // ms from the room's GO to the start: the count of three, and room for a slow phone to hear of it. For a rematch and for two who met through the finder
  LEAD_FIRST: 7600,       // and for the first race with a friend, whose host may be out on the track: a word first, then the grid
  /* waiting */
  WAIT_MS: 1800000,       // a race nobody has joined is kept this long after its host was last here (30 minutes)
  AGAIN_MS: 120000,       // after a race the two seats are kept this long for a rematch
  /* dropouts, during a race */
  KEEP_MS: 10000,         // a player gone this long has lost
  KEEP_CUT_MS: 30000,     // but this long when it was the room that restarted, and then nobody has lost
  /* the finish */
  EARLY_MS: 250,          // a claim may be this far ahead of the room's own clock (the error of the two clocks)
  LATE_MS: 2500,          // and this far behind it, or behind the moment the phone came back
  SPEED_MAX: 85,          // m/s: no car of this mode goes faster (it does 60 on the longest straight), so a car this far from the line at one moment cannot have crossed before another
  HOLD_MS: 1500,          // how long the room waits for the other's claim before it speaks
  HOLD_GONE_MS: 4000,     // and when the other phone has dropped out of touch
  HOME_MS: 25000,         // the other has this long to get home once the first is
  RACE_MS: 240000,        // no race lasts longer
  PHOTO_MS: 150,          // a margin under this is a photo finish: about a car's length, and what the picture can still be wrong about on an ordinary connection (test/versus/race.js, part A)
};

export const VMSG = { POSE: 1, SYNC: 2, READY: 3, FIN: 4, AGAIN: 5, BYE: 6, AWAY: 7, BACK: 8, SEEK: 9, STOP: 10, YES: 11, NO: 12, REACT: 0x10 };
export const VPOSE_BYTES = 26;
export const VFLAG = { SLIDING: 1, BRAKING: 2, DRIFTING: 4, SPINNING: 8, BOOST: 16, HANDBRAKE: 32, HOME: 64 };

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

/* the hello, checked: { key, look, token, seek } or null. Everything a phone sends is untrusted */
export function readHello(text, KEY) {
  if (typeof text !== 'string' || text.length > VS.HELLO_MAX) return null;
  let m = null; try { m = JSON.parse(text); } catch (e) { return null; }
  if (!m || m.t !== 'hello' || typeof m.key !== 'string' || !KEY.test(m.key)) return null;
  const look = Array.isArray(m.look) ? m.look.slice(0, 5).map(x => (Number.isInteger(x) && x >= 0 && x <= 63 ? x : 0)) : [];
  while (look.length < 5) look.push(0);
  return { v: m.v, key: m.key, look, token: typeof m.token === 'string' && /^[a-f0-9]{32}$/.test(m.token) ? m.token : null };
}

/* THE FINISH ---------------------------------------------------------- */
/* The earliest a car could have crossed, from its last place short of the line: { t (ms on the race clock), dist (m) } and the run's metres */
export const earliest = (pose, metres) => pose ? pose.t + Math.max(0, metres - pose.dist) / VS.SPEED_MAX * 1000 : 0;
/* A claimed finish, checked. ms: the claim; el: the race clock now, on the room's own clock; pose: the last place that phone sent short of the line; metres: the run's; floor: the quickest the track can be driven, ms; back: how long ago (ms) the phone came back from a dropout, with how long it had been gone (gone), or null.
   Returns { ms, ok }. A claim that cannot be true is not thrown away, or a phone with a broken clock would never get home: it counts as the moment it arrived, which no false claim can better. */
export function readClaim(ms, el, pose, metres, floor, away) {
  const late = VS.LATE_MS + (away || 0);
  const ok = Number.isFinite(ms) && ms <= el + VS.EARLY_MS && ms >= el - late && ms >= floor && ms >= earliest(pose, metres) - 1;
  return { ms: Math.round(ok ? Math.min(ms, el + VS.EARLY_MS) : Math.max(el, floor)), ok };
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
