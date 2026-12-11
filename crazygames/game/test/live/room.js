/* THE ROOM'S OWN LIMITS (briefs/PARK-LIVE.md: "the room refuses oversized
   or too-frequent messages and the 12th connection", "the off switch",
   names blocked "again in the room", horn and reactions rate limited "in
   the room"). The real Worker and room under wrangler dev, scripted Node
   sockets, every answer known before it is asked:

   A  rooms shut (ROOMS_OPEN unset): health says open false, a join is
      refused 503 and no socket opens
   B  rooms open: hi, join and left go round; a pose is relayed to the
      others with the sender's id, never back to the sender; ping is
      answered pong
   C  horns and reactions sent faster than the room's gaps: only the
      spaced ones reach the others
   D  a 65 byte message closes its socket (4009); 31 in a second close
      theirs (4008); a malformed message is dropped and the socket lives;
      the others hear each one leave
   E  names: a blocked name in the join address and in a look message
      becomes a generated one in the room; a good one is kept
   F  the 12th connection: with one room allowed (ROOMS_MAX 1) eleven get
      in and the 12th is refused; with the full cap the 12th lands in
      another room, with another code; a friend's code lands in that
      room; an invented code starts nothing (lands in room 0)

   node game/test/live/room.js     (from crazygames/) */
import { startDev, connect, until, sleep, joinUrl, checker, rawGet } from './lib.js';
import { MSG, encodePose, encodeLook, roomCode, REACTIONS } from '../../src/live/protocol.js';
import { generatedName, NAMES } from '../../src/live/names.js';

const C = checker('room');
const pose = (x, t) => encodePose({ x, z: 2, yaw: 1, speed: 10, slip: 0.2, steer: 0.5, flags: 1 }, t);

async function shut() {
  console.log('\nA  rooms shut');
  const d = await startDev(8801, {});
  try {
    const h = await (await fetch(d.origin + '/live/health')).json();
    C.check('A health says shut', h.ok === true && h.open === false, h);
    const r = await rawGet(d.origin + '/live/join', { Upgrade: 'websocket' });
    C.check('A join refused 503', r.status === 503, r.status);
    const c = await connect(joinUrl(d.origin, { name: 'Kira' }));
    C.check('A no socket opens', !c.opened, c.closed);
    const nf = await fetch(d.origin + '/live/whatever');
    C.check('A another /live/ path is 404', nf.status === 404, nf.status);
  } finally { await d.stop(); }
}

async function open() {
  console.log('\nB to F  rooms open');
  const d = await startDev(8802, { ROOMS_OPEN: 'true' });
  try {
    const h = await (await fetch(d.origin + '/live/health')).json();
    C.check('B health says open', h.open === true, h);
    const a = await connect(joinUrl(d.origin, { name: 'Kira', look: '1.2.3.4.5' }));
    await until(() => a.json('hi').length);
    const hiA = a.json('hi')[0];
    C.check('B first in: hi with id 1, nobody else, room 0', hiA && hiA.id === 1 && hiA.players.length === 0 && hiA.code === roomCode(0) && hiA.name === 'Kira', hiA);
    const b = await connect(joinUrl(d.origin, { name: 'Juss' }));
    await until(() => b.json('hi').length && a.json('join').length);
    const hiB = b.json('hi')[0], jA = a.json('join')[0];
    C.check('B second in: hi lists the first, with look', hiB.id === 2 && hiB.players.length === 1 && hiB.players[0].name === 'Kira' && hiB.players[0].look.join('.') === '1.2.3.4.5', hiB);
    C.check('B the first hears the join', jA && jA.id === 2 && jA.name === 'Juss', jA);
    a.send(pose(12.34, 500));
    await until(() => b.bin(MSG.POSE).length);
    const p = b.bin(MSG.POSE)[0];
    C.check('B a pose reaches the other: 18 bytes with the sender id', p && p.length === 18 && p[1] === 1, p && [...p.slice(0, 4)]);
    await sleep(150);
    C.check('B never back to the sender', a.bin(MSG.POSE).length === 0, a.bin(MSG.POSE).length);
    a.send('ping');
    await until(() => a.msgs.some(m => m.data === 'pong'));
    C.check('B ping answered pong', a.msgs.some(m => m.data === 'pong'));

    console.log('\nC  horns and reactions spaced in the room');
    for (let i = 0; i < 3; i++) { a.send(new Uint8Array([MSG.HORN])); await sleep(100); }
    await sleep(300);
    C.check('C three horns 0.1 s apart: one relayed', b.bin(MSG.HORN).length === 1, b.bin(MSG.HORN).length);
    await sleep(700);
    a.send(new Uint8Array([MSG.HORN]));
    await until(() => b.bin(MSG.HORN).length >= 2);
    C.check('C a horn after the gap: relayed, with the id', b.bin(MSG.HORN).length === 2 && b.bin(MSG.HORN)[1][1] === 1, b.bin(MSG.HORN).length);
    for (let i = 0; i < 4; i++) { a.send(new Uint8Array([MSG.REACT + 3])); await sleep(200); }
    await sleep(300);
    const reacts = b.msgs.filter(m => m.data instanceof Uint8Array && m.data[0] >= MSG.REACT && m.data[0] < MSG.REACT + 6);
    C.check('C four reactions 0.2 s apart: one relayed, the fourth reaction', reacts.length === 1 && reacts[0].data[0] === MSG.REACT + 3, reacts.length);
    a.send(new Uint8Array([MSG.REACT + REACTIONS.length]));
    await sleep(1600); a.send(new Uint8Array([MSG.REACT + 15]));
    await sleep(300);
    C.check('C a reaction byte past the list (' + REACTIONS.length + '): dropped', b.msgs.filter(m => m.data instanceof Uint8Array && m.data[0] >= MSG.REACT).length === 1);

    console.log('\nD  oversized, too frequent, malformed');
    const big = await connect(joinUrl(d.origin, { name: 'Big' }));
    await until(() => big.json('hi').length);
    big.send(new Uint8Array(65));
    await until(() => big.closed, 3000);
    C.check('D 65 bytes: closed 4009', big.closed && big.closed.code === 4009, big.closed);
    const fast = await connect(joinUrl(d.origin, { name: 'Fast' }));
    await until(() => fast.json('hi').length);
    for (let i = 0; i < 31; i++) fast.send(pose(i, i));
    await until(() => fast.closed, 3000);
    C.check('D 31 messages in a second: closed 4008', fast.closed && fast.closed.code === 4008, fast.closed);
    const ok30 = await connect(joinUrl(d.origin, { name: 'Steady' }));
    await until(() => ok30.json('hi').length);
    for (let i = 0; i < 30; i++) ok30.send(pose(i, i));
    await sleep(600);
    C.check('D 30 in a second: still open', !ok30.closed, ok30.closed);
    const bad = await connect(joinUrl(d.origin, { name: 'Odd' }));
    await until(() => bad.json('hi').length);
    const before = b.msgs.length;
    bad.send(new Uint8Array([99, 1, 2, 3, 4])); bad.send(new Uint8Array([MSG.POSE, 1, 2])); bad.send('hello'); bad.send(new Uint8Array([MSG.LOOK, 99, 0, 0, 0, 0, 65, 66]));
    await sleep(500);
    const relayed = b.msgs.slice(before).filter(m => !(m.data && (m.data.t === 'join' || m.data.t === 'left')));
    C.check('D malformed (unknown type, short pose, text, look out of range): nothing relayed, socket open', relayed.length === 0 && !bad.closed, relayed.map(m => m.data));
    C.check('D the others heard both closed sockets leave (ids are reused once free)', b.json('left').length === 2, b.json('left'));
    for (const s of [ok30, bad]) s.close();

    console.log('\nE  names in the room');
    const rude = await connect(joinUrl(d.origin, { name: 'fuck 1' }));
    await until(() => rude.json('hi').length);
    const rn = rude.json('hi')[0].name;
    const generated = /^([A-Z][a-z]+) ([A-Z][a-z]+) (\d\d)$/.exec(rn);
    C.check('E a blocked name in the address: generated in the room', rn !== 'fuck 1' && generated && NAMES.ADJ.includes(generated[1]), rn);
    const odd = await connect(joinUrl(d.origin, { name: '<b>x</b>' }));
    await until(() => odd.json('hi').length);
    C.check('E a name with other characters: generated', /^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/.test(odd.json('hi')[0].name), odd.json('hi')[0].name);
    rude.send(encodeLook([1, 1, 1, 1, 1], 'Sh1t head'));
    await until(() => b.json('look').length);
    const lk = b.json('look')[0];
    C.check('E a blocked name in a look: generated, sent to all', lk && lk.name !== 'Sh1t head' && /\d\d$/.test(lk.name) && rude.json('look').length === 1, lk);
    await sleep(1100);
    rude.send(encodeLook([2, 0, 0, 0, 0], 'Nice Guy'));
    await until(() => b.json('look').length >= 2);
    C.check('E a good name in a look: kept', b.json('look')[1] && b.json('look')[1].name === 'Nice Guy', b.json('look')[1]);
    for (const s of [a, b, rude, odd]) s.close();
    await sleep(400);

    console.log('\nF  the 12th connection, rooms and codes');
    const many = [];
    for (let i = 0; i < 12; i++) { const s = await connect(joinUrl(d.origin, { name: 'Car ' + i })); await until(() => s.json('hi').length || s.closed); many.push(s); }
    const codes = many.map(s => (s.json('hi')[0] || {}).code);
    C.check('F eleven share room 0', codes.slice(0, 11).every(c => c === roomCode(0)), codes);
    C.check('F the 12th lands in another room (room 1)', codes[11] === roomCode(1), codes[11]);
    const friend = await connect(joinUrl(d.origin, { name: 'Friend', room: roomCode(1) }));
    await until(() => friend.json('hi').length);
    C.check('F a friend with room 1 code lands in room 1, with the 12th', friend.json('hi')[0].code === roomCode(1) && friend.json('hi')[0].players.length === 1, friend.json('hi')[0]);
    many[3].close(); await sleep(300);
    const invented = await connect(joinUrl(d.origin, { name: 'Guess', room: 'QQQQ' }));
    await until(() => invented.json('hi').length);
    C.check('F an invented code starts nothing: room 0 with space', invented.json('hi')[0].code === roomCode(0), invented.json('hi')[0].code);
    const full0 = await connect(joinUrl(d.origin, { name: 'Late', room: roomCode(0) }));
    await until(() => full0.json('hi').length);
    C.check('F a friend code for a full room: another room with space', full0.json('hi')[0].code !== roomCode(0), full0.json('hi')[0].code);
    for (const s of many.concat([friend, invented, full0])) s.close();
  } finally { await d.stop(); }

  const one = await startDev(8803, { ROOMS_OPEN: 'true', ROOMS_MAX: '1' });
  try {
    const many = [];
    for (let i = 0; i < 12; i++) { const s = await connect(joinUrl(one.origin, { name: 'Car ' + i })); await until(() => s.json('hi').length || s.closed); many.push(s); }
    C.check('F one room allowed: eleven in', many.slice(0, 11).every(s => s.opened && s.json('hi').length), many.map(s => s.opened));
    C.check('F one room allowed: the 12th refused', !many[11].opened, many[11].closed);
    const r = await rawGet(one.origin + '/live/join', { Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13' });
    C.check('F refused as full, 503', r.status === 503 && JSON.parse(r.body).full === true, r);
    for (const s of many) s.close();
  } finally { await one.stop(); }
}

await shut();
await open();
process.exit(C.done() ? 0 : 1);
