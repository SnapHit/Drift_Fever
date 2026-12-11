/* THE STUNT PARK, LIVE: what the phones and the room say to each other
   (briefs/PARK-LIVE.md). Shared, byte for byte, by the game (live/client.js)
   and the Worker's room (worker/index.js, at the repository root), so the
   two can never disagree about a message.

   Every phone drives its own car exactly as before. It sends its car's
   pose about ten times a second while someone else is in the room, and
   nothing while it is alone; the room relays each pose to the others at
   once and simulates nothing. Look and name go once on joining (in the
   join address) and again when they change. Horn and reactions are one
   byte each. The room's own news (who is here, who joined, who left, a
   new name or look) is JSON text; everything a phone sends is binary.

   Phone to room (binary):
     POSE   17 bytes: type, x cm (int32), z cm (int32), heading (1/256 of a
            turn), speed cm/s (int16), slide angle (1/256 of a turn, int8),
            steer (int8, -127 to 127), flags, sender clock ms (uint16)
     HORN   1 byte
     REACT  1 byte, REACT + 0 to 5
     LOOK   type, car, paint, wheels, glow, smoke, then the name in ASCII
   Room to phone:
     binary POSE   18 bytes: type, sender id, then the 16 bytes as sent
     binary HORN   2 bytes: type, sender id
     binary REACT  2 bytes: the reaction's byte, sender id
     text   {t:'hi', id, name, look, code, max, players:[{id,name,look}]}
            {t:'join', id, name, look}  {t:'left', id}  {t:'look', id, name, look}
   Text 'ping' is answered 'pong' by the runtime without waking the room. */

export const LIVE = {
  /* the room's limits, which bound the cost */
  ROOM_MAX:        11,       // connections a room takes: you and ten others. The 12th goes to another room
  ROOMS_MAX:       20,       // rooms that can ever exist; the Worker's ROOMS_MAX variable may only lower it (for the probes)
  MSG_MAX:         64,       // bytes in one incoming message, or the socket closes
  RATE_MAX:        30,       // incoming messages in one second, or the socket closes
  HORN_GAP_ROOM:   800,      // ms between one player's horns the room relays; closer ones are dropped
  REACT_GAP_ROOM:  1500,     // ms between one player's reactions the room relays
  LOOK_GAP_ROOM:   1000,     // ms between one player's look or name changes the room takes
  STALE_MS:        75000,    // a socket silent this long (no message, no ping) is closed as gone
  SWEEP_MS:        5000,     // how often, at most, the room looks for silent sockets (only when woken by a message)
  /* the phone */
  SEND_MS:         100,      // a pose every this many ms while moving (10 a second) and someone else is here
  STILL_MS:        2000,     // and at most every this many while nothing has changed
  PING_MS:         20000,    // a ping when nothing else was sent for this long, to keep the connection
  HORN_GAP:        1000,     // ms between one's own horns
  REACT_GAP:       2000,     // ms between one's own reactions (a bubble lasts about this long)
  LOOK_GAP:        1200,     // ms between look or name messages; a change inside it waits
  INTERP_MS:       100,      // others are drawn this far in the past, plus what their jitter asks for
  INTERP_MAX:      250,      // and never further
  EXTRAP_MS:       300,      // past the newest pose, a car carries on along its speed and heading this long, then stands
  DROP_MS:         15000,    // a car with no pose for this long is not drawn until it sends again
  RETRY_MS:        [1000, 2000, 4000, 8000, 15000, 30000],   // waits before each reconnect after a connection that had been open
  RETRY_SHUT_MS:   60000,
  QUIET_MS:        12000,    // after a drop, how long someone who was here may take to come back without being said to have left (or to have joined on return)    // and before asking again when the rooms were shut, full or unreachable
};

export const MSG = { POSE: 1, HORN: 2, LOOK: 4, REACT: 0x10 };
export const POSE_BYTES = 17;
export const REACTIONS = ['Nice drift!', 'Follow me!', 'Race you!', 'LOL', 'GG', '\u{1F525}', 'Too slow!', 'Skill issue', 'Is that all?', '\u{1F971}'];   // the last four are taunts (12 December 2026, by the author's word: "not all just happy happy love joy"); cheeky, never cruel, for a room that may hold teenagers. At most 16 (MSG.REACT + n stays under 0x20)
export const FLAG = { SLIDING: 1, BRAKING: 2, DRIFTING: 4, SPINNING: 8, BOOST: 16, HANDBRAKE: 32 };

const TURN = Math.PI * 2;
const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));

/* the player's car to 17 bytes; t is the sender's clock in ms */
export function encodePose(p, t) {
  const b = new Uint8Array(POSE_BYTES), v = new DataView(b.buffer);
  b[0] = MSG.POSE;
  v.setInt32(1, clampInt(p.x * 100, -2e9, 2e9), true);
  v.setInt32(5, clampInt(p.z * 100, -2e9, 2e9), true);
  b[9] = ((Math.round((p.yaw / TURN) * 256) % 256) + 256) % 256;
  v.setInt16(10, clampInt(p.speed * 100, -32767, 32767), true);
  v.setInt8(12, clampInt((p.slip || 0) / TURN * 256, -127, 127));
  v.setInt8(13, clampInt((p.steer || 0) * 127, -127, 127));
  b[14] = p.flags & 255;
  v.setUint16(15, (Math.round(t) % 65536 + 65536) % 65536, true);
  return b;
}
/* 16 bytes of a pose starting at off (as relayed, after the type and the id) */
export function decodePose(b, off) {
  const v = new DataView(b.buffer, b.byteOffset + off, 16);
  return {
    x: v.getInt32(0, true) / 100, z: v.getInt32(4, true) / 100,
    yaw: b[off + 8] / 256 * TURN, speed: v.getInt16(9, true) / 100,
    slip: v.getInt8(11) / 256 * TURN, steer: v.getInt8(12) / 127,
    flags: b[off + 13], t: v.getUint16(14, true),
  };
}

/* look: [car, paint, wheels, glow, smoke] as small indexes, name ASCII */
export function encodeLook(look, name) {
  const n = String(name || '').slice(0, 16);
  const b = new Uint8Array(6 + n.length);
  b[0] = MSG.LOOK;
  for (let i = 0; i < 5; i++) b[1 + i] = clampInt((look && look[i]) || 0, 0, 63);
  for (let i = 0; i < n.length; i++) b[6 + i] = n.charCodeAt(i) & 127;
  return b;
}
export function decodeLook(b) {
  if (b.length < 6 || b.length > 6 + 16) return null;
  const look = [b[1], b[2], b[3], b[4], b[5]];
  if (look.some(x => x > 63)) return null;
  let name = '';
  for (let i = 6; i < b.length; i++) name += String.fromCharCode(b[i]);
  return { look, name };
}
/* the look as it travels in the join address: five numbers with dots */
export function lookParam(look) { return (look || [0, 0, 0, 0, 0]).map(x => clampInt(x || 0, 0, 63)).join('.'); }
export function parseLook(s) {
  const a = String(s || '').split('.').slice(0, 5).map(x => +x);
  while (a.length < 5) a.push(0);
  return a.map(x => (Number.isInteger(x) && x >= 0 && x <= 63 ? x : 0));
}

/* ROOM CODES: a fixed code for each of the rooms there can ever be, so a
   code invented by a client names no room and starts nothing. Four
   consonants (no vowels, so no words), from the room's number. */
const ALPHA = 'BCDFGHJKLMNPQRSTVWXZ';
export function roomCode(i) {
  let h = Math.imul(i + 1, 2654435761) >>> 0;
  h = (h ^ (h >>> 15)) >>> 0; h = Math.imul(h, 2246822519) >>> 0; h = (h ^ (h >>> 13)) >>> 0; h = Math.imul(h, 3266489917) >>> 0; h = (h ^ (h >>> 16)) >>> 0;
  let s = '';
  for (let k = 0; k < 4; k++) { s += ALPHA[h % ALPHA.length]; h = Math.floor(h / ALPHA.length); }
  return s;
}
export function roomIndex(code) {
  const c = String(code || '').toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) return -1;
  for (let i = 0; i < LIVE.ROOMS_MAX; i++) if (roomCode(i) === c) return i;
  return -1;
}
