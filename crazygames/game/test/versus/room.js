/* THE ROOM OF A RACE BETWEEN TWO PEOPLE (briefs/VERSUS.md; worker/races.js):
   the real Worker under wrangler dev and scripted Node players on the
   game's own client. Every answer is known before it is asked.

   A  the rules, in Node: codes, messages there and back, a claim judged,
      who won, a dead heat, which recorded run goes
   B  shut (ROOMS_OPEN unset): nothing opens
   C  codes and seats: a host, a guest, a third turned away, an unknown
      code, a code that is not one, one's own link in a newer window, no
      token in what the other is told
   D  the clock: the room's time as two phones read it, plain and through
      80 and 200 ms each way with jitter; the start is one instant
   E  the finish: the first home wins on both; claims from the future, too
      soon for the places sent, quicker than the track can be driven, for
      another race, twice; the loser gets home, or never does; a claim held
      up on the way still counts from when it was made
   F  leaving: one quits, one falls silent, both go, and nothing is left on
      the disk
   G  coming back: the token gives the seat back, a wrong one does not; a
      short drop costs nothing
   H  the room restarted in the middle of a race: both come back and it is
      decided; one who never does is not given a loss
   I  limits: sizes, rates, the hello, races open at once, pages listening
   J  a rematch, on the track the first to ask asked for
   K  finding somebody: two who are waiting, a call to the rest, a no, a yes

   node game/test/versus/room.js [--only DE]     (from crazygames/) */
import { startDev, freshStore, stored, setTally, tally, checker, player, pair, finder, code, key, sleep, until, VS, SET } from './lib.js';
import { startProxy } from '../live/proxy.js';
import { connect, rawGet } from '../live/lib.js';
import * as R from '../../src/versus/rules.js';
import { surplus } from '../../src/versus/runs.js';
import fs from 'node:fs';

const C = checker('room'), args = process.argv.slice(2), ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : 'ABCDEFGHIJKN';
const on = l => ONLY.includes(l);
const won = P => P.S.verdict && P.S.verdict.won;
const VMSG = R.VMSG;

if (on('A')) {
  console.log('\nA  the rules');
  const c = code();
  C.check('A a code is ' + VS.CODE + ' of 32 letters and figures, ' + VS.CODE * 5 + ' bits', R.isCode(c) && R.readCode(c.toLowerCase()) === c && !R.isCode(c + 'A') && !R.isCode('0'.repeat(VS.CODE)) && R.readCode('') === null && VS.CODE * 5 >= 40, c);
  const p = { x: -123.45, z: 678.9, yaw: -1.2, vx: 12.3, vz: -40.5, dist: 1234.56, slip: -0.6, steer: 0.5, flags: 21 }, q = R.decodeVPose(R.encodeVPose(p, 45678));
  C.check('A a place there and back', q.t === 45678 && Math.abs(q.x - p.x) < 0.01 && Math.abs(q.z - p.z) < 0.01 && Math.abs(Math.sin(q.yaw - p.yaw)) < 2e-4 && Math.abs(q.vx - p.vx) < 0.01 && Math.abs(q.dist - p.dist) < 0.01 && q.flags === 21 && R.encodeVPose(p, 1).length === R.VPOSE_BYTES);
  C.check('A a finish and the time there and back', R.decodeFin(R.encodeFin(3, 51234.5)).ms === 51234.5 && R.decodeSync(R.encodeSync(1.5, 1e12)).s === 1e12 && R.decodeSync(R.encodeSync(7.25)).c === 7.25);
  const M = 1600, F = 28000, near = { t: 50000, dist: 1590 };
  C.check('A an honest claim stands', R.readClaim(50300, 50420, near, M, F).ms === 50300 && R.readClaim(50300, 50420, near, M, F).ok);
  const false_ = [['from the future counts from when it came', 52000, 50420, near, 50420], ['before the car can have been there (10 m in 20 ms) counts from when it could have been', 50020, 50420, near, 50117], ['from three seconds ago, of a phone that was talking all along, counts from one second ago', 47500, 50620, null, 49620], ['quicker than the track counts as the quickest', 20000, 21000, null, F], ['that is not a number counts from when it came', NaN, 50420, near, 50420]];
  for (const [what, ms, el, pose, want] of false_) { const r = R.readClaim(ms, el, pose, M, F); C.check('A a claim ' + what, !r.ok && r.ms === want, r); }
  C.check('A a claim with the last place 90 m short 50 ms ago is no finish at all, and with it 40 m short counts from when it could be', R.readClaim(50300, 50420, { t: 50370, dist: 1510 }, M, F).ms === null && R.readClaim(50300, 50420, { t: 50370, dist: 1560 }, M, F).ms === 50840, [R.readClaim(50300, 50420, { t: 50370, dist: 1510 }, M, F), R.readClaim(50300, 50420, { t: 50370, dist: 1560 }, M, F)]);
  C.check('A the same claim from three seconds ago stands when the phone fell quiet four seconds ago', R.readClaim(47500, 50620, null, M, F, 46620).ok);
  C.check('A and one from two seconds ago when its every word comes 1.9 s late, but not three', R.readClaim(48620, 50620, null, M, F, 50620, 1900).ok && !R.readClaim(47500, 50620, null, M, F, 50620, 9000).ok);
  C.check('A a place is believed as far on as a car goes, and no further: 90 m in a second is one, 110 m is not, nor one before the last', R.follows({ t: 1000, dist: 50 }, { t: 2000, dist: 140 }) && !R.follows({ t: 1000, dist: 50 }, { t: 2000, dist: 160 }) && !R.follows({ t: 1000, dist: 50 }, { t: 900, dist: 40 }) && !R.follows(null, { t: 10, dist: 1500 }));
  C.check('A the other could not have been first: short of the line after it, or too far from it before; could: 5 m short 200 ms before', !R.stillOpen(50000, { ms: null, out: null, pose: { t: 50050, dist: 1598 } }, M) && !R.stillOpen(50000, { ms: null, out: null, pose: { t: 49000, dist: 1400 } }, M) && R.stillOpen(50000, { ms: null, out: null, pose: { t: 49800, dist: 1595 } }, M));
  const S = (ms, out) => ({ ms, out: out || null });
  C.check('A who won: the lower time; a dead heat at the same ms; gone; cut off by the room; nobody', R.decide([S(50000), S(50001)]).win === 0 && R.decide([S(50000), S(49999)]).win === 1 && R.decide([S(50000), S(50000)]).win === -1 && R.decide([S(null, 'left'), S(60000)]).win === 1 && R.decide([S(null, 'left'), S(60000)]).why === 'left' && R.decide([S(null, 'cut'), S(60000)]).win === -2 && R.decide([S(null, 'left'), S(null, 'left')]).win === -2 && R.decide([S(null), S(null)]) === null);
  C.check('A a photo finish is a margin under ' + VS.PHOTO_MS + ' ms', R.decide([S(50000), S(50000 + VS.PHOTO_MS - 1)]).photo && !R.decide([S(50000), S(50000 + VS.PHOTO_MS)]).photo);
  const runs = [40, 45, 45.1, 52, 60].map((s, i) => ({ id: 'r' + i, ms: s * 1000, at: i })); C.check('A of recorded runs the older of the nearest two goes, never the ends', surplus(runs) === 'r1' && surplus([{ id: 'a', ms: 1, at: 1 }, { id: 'b', ms: 2, at: 2 }, { id: 'c', ms: 900, at: 0 }]) === 'b', surplus(runs));
}

if (on('B')) {
  console.log('\nB  shut');
  const d = await startDev(8861, {}, { fresh: true });
  try {
    for (const u of [VS.RACE + '?code=' + code() + '&as=host', VS.FIND]) { const r = await rawGet(d.origin + u, { Upgrade: 'websocket' }); C.check('B ' + u.split('?')[0] + ' refused 503', r.status === 503, r.status); }
    C.check('B no recorded runs either', (await fetch(d.origin + VS.RUN + '?t=0&near=50000')).status === 503);
    const p = player(d.origin, { code: code(), as: 'host' }); await sleep(4000); C.check('B a player who tries is never in, and gives up', p.S.state !== 'in' && !p.got('hi').length, p.S.state); p.stop();
  } finally { await d.stop(); }
}

if ([...'CDEFGIJK'].some(on)) {
  const store = freshStore(), d = await startDev(8862, { ROOMS_OPEN: 'true' }, { persist: store });
  const all = [];
  const keep = x => { all.push(x.a, x.b); return x; };
  try {
    if (on('C')) {
      console.log('\nC  codes and seats');
      const { a, b, code: c } = keep(await pair(d.origin, { ready: false }));
      const name = /^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/;
      await a.wait('seat');
      C.check('C the host is seat 0, the guest seat 1, each with a made up name the other hears', a.S.seat === 0 && b.S.seat === 1 && name.test(b.S.seats[0].name) && a.S.seats[1].name === b.S.seats[1].name && a.S.seats[0].name === b.S.seats[0].name, [a.S.seats[0], a.S.seats[1]]);
      const board = await (await fetch(d.origin + '/live/board?b=c:0', { headers: { 'x-player': a.key } })).json(); void board;
      C.check('C neither is told the other\'s token', !JSON.stringify(a.S.seats).includes(b.S.token) && !JSON.stringify(b.S.seats).includes(a.S.token) && a.S.token !== b.S.token && a.S.token.length === 32);
      C.check('C both are given the same track, one of the set', a.S.track === b.S.track && !!SET[a.S.track], a.S.track);
      const third = player(d.origin, { code: c }); await third.wait('no'); C.check('C a third is told it is full', third.S.why === 'full', third.S.why);
      const own = player(d.origin, { code: c, key: a.key }); await own.wait('hi'); await a.wait('no'); C.check('C one\'s own link, opened by oneself in another window, is one\'s own seat, and the older window is told', own.S.seat === 0 && a.S.why === 'moved' && a.S.state === 'over', [own.S.seat, a.S.why]);
      const lost = player(d.origin, { code: code() }); await lost.wait('no'); C.check('C a code nobody made is gone', lost.S.why === 'gone', lost.S.why);
      const wrong = player(d.origin, { code: c, token: 'f'.repeat(32) }); await wrong.wait('no'); C.check('C a wrong token gets no seat', wrong.S.why === 'full', wrong.S.why);
      for (const bad of ['', 'short', "x' OR 1=1", 'O'.repeat(10)]) { const r = await rawGet(d.origin + VS.RACE + '?as=host&code=' + encodeURIComponent(bad), { Upgrade: 'websocket' }); C.check('C "' + bad + '" is no code (400)', r.status === 400, r.status); }
      for (const [from, want] of [['https://example.com', 403], ['null', 403], [d.origin, 101]]) { const r = await rawGet(d.origin + VS.FIND, { Upgrade: 'websocket', Connection: 'Upgrade', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Version': '13', Origin: from }); C.check('C a page of ' + from + ' asking: ' + want, r.status === want, r.status); }
      const plain = await rawGet(d.origin + VS.RACE + '?as=host&code=' + code(), {}); C.check('C only a WebSocket', plain.status === 426, plain.status);
      /* a host who is ready and says nothing for longer than the room stays awake: found on 24 December 2026, when the room forgot it */
      const h = player(d.origin, { code: code(), as: 'host' }); all.push(h); await h.wait('hi'); await sleep(900); h.r.ready(); await sleep(14000); const g = player(d.origin, { code: h.S.code }); all.push(g); await g.wait('hi'); g.r.ready(); const went = await g.wait('go', 4000); C.check('C a host ready and silent for 14 s, the room asleep meanwhile, is still ready when the guest comes', !!went && !!(await h.wait('go', 1000)), { host: g.S.seats[0] && g.S.seats[0].ready }); h.bye(); g.bye();
      own.bye(); await b.wait('end'); C.check('C the host gone before a race, it is over for the guest', b.S.state === 'over' && b.S.why === 'left', b.S.why);
    }
    if (on('D')) {
      console.log('\nD  the clock');
      const truth = performance.now() - Date.now();   // both players and the room share this machine's clock, so the right answer is known
      for (const each of [0, 80, 200]) {
        const px = each ? await startProxy(8870 + each / 10, 8862, { rtt: each * 2, jitter: 0.3, seed: 11 + each }) : null, at = px ? px.origin : d.origin;
        const { a, b } = keep(await pair(d.origin, { originB: at }));
        await sleep(1500);
        const err = P => -P.S.clock.off - truth, st = P => P.S.startAt - truth;   // startAt on this phone's clock, as the room's
        const gap = Math.abs(a.S.startAt - b.S.startAt);
        C.check('D ' + each + ' ms each way with 30% jitter: the far phone reads the room\'s clock within ' + (each ? Math.round(each * 0.3 / 2 + 6) : 4) + ' ms (' + err(b).toFixed(1) + ', round trip ' + b.S.clock.rtt.toFixed(0) + '), and the two start within the same (' + gap.toFixed(1) + ' ms)', Math.abs(err(b)) <= (each ? each * 0.3 / 2 + 6 : 4) && gap <= (each ? each * 0.3 / 2 + 8 : 6), { off: err(b), gap });
        C.check('D the start both were given is one instant on the room\'s clock', a.S.start === b.S.start && Math.abs(st(a) - a.S.start) < 8);
        a.bye(); b.bye(); if (px) await px.close();
      }
    }
    /* a race driven to order: metres into the run by time, the line at ms */
    const M = i => SET[i].metres, runTo = (P, ms) => P.drive(t => Math.min(M(P.S.track) + (t - ms) * 0.03, Math.max(0, M(P.S.track) - (ms - t) * M(P.S.track) / ms)));
    const race = async (msA, msB, o) => {
      const x = keep(await pair(d.origin, o)), { a, b } = x, T = SET[a.S.track];
      x.at = (P, ms) => new Promise(r => setTimeout(r, Math.max(0, P.S.startAt + ms - performance.now())));
      x.T = T; if (msA) runTo(a, msA); if (msB) runTo(b, msB);
      return x;
    };
    const F0 = Math.max(...SET.map(s => s.floor)) + 1000;   // a finish no track's floor refuses
    const jobs = [];   // several races at once: each waits half a minute for its own finish
    const job = (l, f) => { if (on(l)) jobs.push(f().catch(e => C.check(l + ' no throw: ' + (e.stack || e).toString().slice(0, 300), false))); };
    if (on('E')) console.log('\nE  the finish');
    job('E', async () => {
      const x = await race(F0, F0 + 1500), { a, b } = x;
      await x.at(a, F0); a.r.finish(F0); const t0 = Date.now(); await a.wait('verdict', 5000); const wait = Date.now() - t0;
      C.check('E the first home wins, on both, said ' + wait + ' ms after the claim', won(a) === true && won(b) === false && wait < 700, { a: a.S.verdict, b: b.S.verdict });
      await x.at(b, F0 + 1500); b.r.finish(F0 + 1500); await a.wait('home');
      C.check('E the other gets home and both times are known to both, margin 1.5 s', [a, b].every(P => P.S.verdict.ms[0] === F0 && P.S.verdict.ms[1] === F0 + 1500 && P.S.verdict.margin === 1500), b.S.verdict);
      a.r.finish(1); a.r.link.send(R.encodeFin(a.S.n, F0 - 900)); await sleep(300); C.check('E a second claim changes nothing', a.S.verdict.ms[0] === F0 && a.got('verdict').length === 1 && b.got('verdict').length === 1);
      a.bye(); b.bye();
    });
    job('E', async () => {   // the closer race: the second across is heard first
      const x = await race(F0, F0 + 40), { a, b } = x;
      await x.at(b, F0 + 45); b.r.finish(F0 + 40); await x.at(a, F0 + 420); a.r.finish(F0);
      await a.wait('verdict', 5000);
      C.check('E home 40 ms apart, the winner\'s word 375 ms later than the loser\'s: the winner still wins, a photo finish', won(a) === true && won(b) === false && a.S.verdict.photo && a.S.verdict.margin === 40, a.S.verdict);
      a.bye(); b.bye();
    });
    job('E', async () => {
      const x = await race(F0, F0), { a, b } = x;
      await x.at(a, F0 + 5); a.r.finish(F0); b.r.finish(F0); await a.wait('verdict', 5000);
      C.check('E the same millisecond is a dead heat on both, and nobody lost', a.S.verdict.tie && b.S.verdict.tie && won(a) === null && won(b) === null, a.S.verdict); a.bye(); b.bye();
    });
    for (const [what, claim, when, lo, hi] of [['from the future (10 s ahead), three seconds short of the line', F0 + 9000, F0 - 1000, null], ['of nothing, a second short of it', 0, F0 + 900, null], ['a second before the car was there, with places sent all along', F0 + 900, F0 + 2000, F0 + 1850, F0 + 2100]]) job('E', async () => {
      /* the cheat is a: its car gets there at F0 + 2000, and its places say so; b is honest, at F0 + 1000 */
      const x = await race(F0 + 2000, F0 + 1000), { a, b } = x;
      await x.at(a, when); a.r.finish(claim); x.at(b, F0 + 1000).then(() => b.r.finish(F0 + 1000));
      await b.wait('verdict', 9000); if (lo) await b.wait('home', 5000); const ms = b.S.verdict && b.S.verdict.ms[0];
      C.check('E a claim ' + what + (lo ? ' counts from the earliest its own places allow' : ' is no finish'), b.S.verdict && b.S.verdict.won === true && a.S.verdict.won === false && (lo ? ms >= lo && ms <= hi : ms === null), { claim, ms: b.S.verdict && b.S.verdict.ms });
      a.bye(); b.bye();
    });
    job('E', async () => {
      const x = await race(F0, F0 + 90000), { a, b } = x;
      a.r.link.send(R.encodeFin(a.S.n + 1, 5)); a.r.link.send(R.encodeFin(a.S.n, 5)); await sleep(200);
      C.check('E a claim before the start, or for another race, is nothing', !a.got('verdict').length);
      await x.at(a, F0); a.r.finish(F0); await b.wait('verdict', 5000); const t0 = Date.now(); await a.wait('home', VS.HOME_MS + 4000); const s = (Date.now() - t0) / 1000;
      C.check('E the other never home: given up on after ' + s.toFixed(1) + ' s, the winner as said', won(a) === true && a.S.verdict.ms[1] === null && a.S.verdict.out[1] === 'late' && Math.abs(s - VS.HOME_MS / 1000) < 3, a.S.verdict); a.bye(); b.bye();
    });
    if (on('F')) console.log('\nF  leaving');
    job('F', async () => {
      const x = await race(0, F0), { a, b } = x; await x.at(a, 3000); a.bye(); await b.wait('out');
      C.check('F one quits: the other is told at once, and is still racing', b.got('out')[0].why === 'left' && !b.S.verdict);
      await x.at(b, F0); b.r.finish(F0); await b.wait('verdict'); C.check('F and wins when home', won(b) === true && b.S.verdict.why === 'left', b.S.verdict); b.bye();
    });
    job('F', async () => {
      const x = await race(0, F0), { a, b } = x; a.drive(t => t * 0.03); await x.at(a, 4000); a.stopDriving(); const t0 = Date.now();   // the socket stays open and says nothing, as a phone in a tunnel does
      await b.wait('out', VS.KEEP_MS + 6000); const s = (Date.now() - t0) / 1000;
      C.check('F one falls silent: lost after ' + s.toFixed(1) + ' s (the rule is ' + VS.KEEP_MS / 1000 + ')', s > VS.KEEP_MS / 1000 - 0.5 && s < VS.KEEP_MS / 1000 + 1.5 && b.got('out')[0].why === 'left'); b.bye(); a.bye();
    });
    job('F', async () => { const x = await race(0, 0), { a, b } = x; await x.at(a, 1500); a.bye(); b.bye(); await sleep(200); C.check('F both quit', a.S.state === 'over' && b.S.state === 'over'); });
    job('F', async () => { const x = await race(F0, F0 + 500), { a, b } = x; await x.at(a, 2000); a.cut(); b.cut(); });   // both phones gone without a word: the alarm must clear it
    if (on('G')) console.log('\nG  coming back');
    job('G', async () => {
      const x = await race(F0, F0 + 800), { a, b, code: c } = x; await x.at(a, 6000); a.cut(); await b.wait('seat', 4000, b.got('seat').length + 1);
      C.check('G a drop is told to the other', b.S.seats[0].here === false);
      const thief = player(d.origin, { code: c, token: '0123456789abcdef0123456789abcdef' }); await thief.wait('no'); C.check('G somebody with another token does not get the seat', thief.S.why === 'full', thief.S.why);
      await sleep(3500);
      const a2 = player(d.origin, { code: c, token: a.S.token, key: a.key }); all.push(a2); await a2.wait('hi');
      C.check('G the token gives the seat back, in the same race', a2.S.seat === 0 && a2.S.start === a.S.start && !a2.S.verdict); await sleep(900);
      C.check('G and the start is the same instant (' + Math.abs(a2.S.startAt - a.S.startAt).toFixed(1) + ' ms apart)', Math.abs(a2.S.startAt - a.S.startAt) < 8);
      runTo(a2, F0); await x.at(a2, F0); a2.r.finish(F0); await b.wait('verdict', 5000); C.check('G four seconds away cost nothing: it wins', won(a2) === true && won(b) === false, b.S.verdict); a2.bye(); b.bye();
    });
    job('G', async () => {
      /* over the line while the room cannot be reached: the claim is made when it can */
      const x = await race(F0, F0 + 2500), { a, b, code: c } = x; await x.at(a, F0 - 600); a.cut(); await sleep(2200); const a2 = player(d.origin, { code: c, token: a.S.token, key: a.key }); all.push(a2); await a2.wait('hi'); await until(() => a2.S.startAt !== null); a2.r.finish(F0); await b.wait('verdict', 6000);
      C.check('G home during a drop, told 1.6 s later: counted from the line, and first', a2.S.verdict.ms[0] === F0 && won(a2) === true && won(b) === false, b.S.verdict); a2.bye(); b.bye();
    });
    job('G', async () => {
      const x = await race(0, 0), { a, b, code: c } = x; b.drive(t => t * 0.03); await x.at(a, 1000); a.cut(); await b.wait('out', VS.KEEP_MS + 4000); const a2 = player(d.origin, { code: c, token: a.S.token, key: a.key }); await a2.wait('hi');
      C.check('G back after more than ' + VS.KEEP_MS / 1000 + ' s: the seat is there and the race is lost', a2.S.seats[0].out === 'left', a2.S.seats[0]); a2.bye(); b.bye();
    });
    if (on('J')) console.log('\nJ  a rematch');
    job('J', async () => {
      const x = await race(F0, F0 + 300), { a, b } = x, was = a.S.track; await x.at(a, F0); a.r.finish(F0); a.r.again((was + 3) % SET.length); await x.at(b, F0 + 300); b.r.finish(F0 + 300); await b.wait('again', 4000);
      C.check('J one asks: the other is told, and nothing starts', b.S.seats[0].again === true && !b.got('next').length);
      C.check('J and hears which track was asked for', b.S.after === (was + 3) % SET.length && a.S.after === b.S.after, [was, b.S.after]);
      b.r.again((was + 1) % SET.length); await a.wait('next'); await b.wait('next'); C.check('J both ask, for two tracks: it is the first one\'s, for both', a.S.track === (was + 3) % SET.length && b.S.track === a.S.track && a.S.n === 1 && !a.S.verdict && a.S.startAt === null);
      a.r.ready(); b.r.ready(); await a.wait('go', 4000, 2); C.check('J and a start of its own, ' + VS.LEAD / 1000 + ' s off', b.S.start === a.S.start && a.S.startAt - performance.now() > VS.LEAD - 900 && a.S.startAt - performance.now() < VS.LEAD + 100);
      a.bye(); await b.wait('end', 3000); C.check('J one gone before it starts: the other is told, the count stops and nobody has lost', b.S.startAt === null && !b.S.verdict && b.S.why === 'left', b.S.why); b.bye();
    });
    await Promise.all(jobs);

    if (on('F')) {
      await sleep(VS.KEEP_MS + 3500); for (const p of all) p.cut(); await sleep(1500);
      const s = stored(store); C.check('F with every race over and everybody gone, no race is left on the disk, nor on the list of open ones', s.races === 0 && s.open === 0, s);
      const one = player(d.origin, { code: code(), as: 'host' }); await one.wait('hi'); await sleep(500); const s2 = stored(store); C.check('F known answer: one open race is there to be seen', s2.races === 1 && s2.open === 1, s2); one.bye(); await sleep(700); const s3 = stored(store); C.check('F and is gone when its host leaves', s3.races === 0 && s3.open === 0, s3);
    }
    if (on('I')) {
      console.log('\nI  limits');
      const url = (c, as) => d.origin.replace('http', 'ws') + VS.RACE + '?as=' + as + '&code=' + c, hello = k => JSON.stringify({ t: 'hello', v: VS.TALK, key: k, look: [0, 0, 0, 0, 0] });
      const raw = async f => { const s = await connect(url(code(), 'host')); await f(s); return s; };
      const big = await raw(async s => { s.send(hello(key())); await until(() => s.json('hi').length); s.send(new Uint8Array(VS.MSG_MAX + 1)); await until(() => s.closed, 3000); }); C.check('I ' + (VS.MSG_MAX + 1) + ' bytes closes the socket (4009)', big.closed && big.closed.code === 4009, big.closed);
      const long = await raw(async s => { s.send('x'.repeat(VS.HELLO_MAX + 1)); await until(() => s.closed, 3000); }); C.check('I a hello too long closes it (4009)', long.closed && long.closed.code === 4009, long.closed);
      const fast = await raw(async s => { s.send(hello(key())); await until(() => s.json('hi').length); for (let i = 0; i < VS.BURST + 9; i++) s.send(R.encodeSync(i)); await until(() => s.closed, 3000); }); C.check('I ' + (VS.BURST + 9) + ' messages at once closes it (4008)', fast.closed && fast.closed.code === 4008, fast.closed);
      const burst = await raw(async s => { s.send(hello(key())); await until(() => s.json('hi').length); for (let i = 0; i < 100; i++) s.send(R.encodeSync(i)); await until(() => s.bin(VMSG.SYNC).length === 100, 3000); await sleep(300); }); C.check('I a hundred at once, as from a phone back in touch after some seconds, do not', !burst.closed && burst.bin(VMSG.SYNC).length === 100, burst.closed); burst.close();
      const odd = await raw(async s => { s.send('{"t":"hello"}'); s.send('{'); s.send(JSON.stringify({ t: 'hello', v: VS.TALK, key: '<b>' })); s.send(new Uint8Array([VMSG.READY, 0])); await sleep(500); }); C.check('I no hello, or a bad one, gets no seat and no answer', !odd.msgs.length && !odd.closed, odd.msgs.slice(0, 2)); odd.close();
      const old = await raw(async s => { s.send(JSON.stringify({ t: 'hello', v: 999, key: key() })); await until(() => s.json('no').length); }); C.check('I a page of another build is told so', old.json('no')[0].why === 'old');
      const junk = await raw(async s => { s.send(hello(key())); await until(() => s.json('hi').length); for (const m of [[99], [VMSG.POSE, 1, 2], [VMSG.READY], [VMSG.FIN, 0], [VMSG.REACT + 15], [VMSG.AGAIN], [0]]) s.send(new Uint8Array(m)); await sleep(500); }); C.check('I malformed messages are dropped and the socket lives', !junk.closed && junk.msgs.length === 1, junk.msgs.length); junk.close();
      /* races open at once */
      const many = []; for (let i = 0; i < VS.RACES_MAX + 3; i++) { const p = player(d.origin, { code: code(), as: 'host' }); many.push(p); await until(() => p.got('hi').length || p.got('no').length, 5000); }
      const inn = many.filter(p => p.got('hi').length).length, no = many.filter(p => p.S.why === 'busy').length; C.check('I ' + VS.RACES_MAX + ' races open at once, and no more: ' + inn + ' in, ' + no + ' turned away', inn <= VS.RACES_MAX && inn >= VS.RACES_MAX - 5 && no >= 3 && inn + no === many.length, { inn, no });
      for (const p of many) p.bye(); await sleep(1500);
      let again = null; for (let i = 0; i < 20 && !(again && again.S.state === 'in'); i++) { await sleep(1000); again = player(d.origin, { code: code(), as: 'host' }); await until(() => again.got('hi').length || again.got('no').length, 5000); }
      C.check('I and room again once they are over', again.S.state === 'in', again.S.why); again.bye();
    }
    if (on('N')) {
      console.log('\nN  the track is chosen');
      const c = code(), say = (P, ...m) => P.r.link.send(new Uint8Array(m)), join = async (o, w) => { const p = player(d.origin, o); all.push(p); await p.wait(w || 'hi'); return p; };
      const h = await join({ code: c, as: 'host', track: 3 }), g = await join({ code: c }); C.check('N a host asks for a track with the greeting and has it, and the friend is told the same', h.S.track === 3 && g.S.track === 3, [h.S.track, g.S.track]);
      say(g, VMSG.TRACK, 0, 1); for (const m of [[], [0], [1, 2], [0, SET.length], [0, 255], [0, 3], [0, 1, 1]]) say(h, VMSG.TRACK, ...m); await sleep(500); C.check('N a friend may not choose, and nonsense chooses nothing', !g.got('track').length && !h.got('track').length && !h.S.start);
      g.r.ready(); await sleep(300); h.r.choose(4); await g.wait('track'); C.check('N the host chooses another: the friend is told, and is ready no more', g.S.track === 4 && g.S.ready === -1 && h.S.track === 4);
      say(g, VMSG.READY, 0, 3); h.r.ready(); await sleep(700); C.check('N ready for the track it was is not ready for the one it is', !h.S.start && !g.S.start);
      g.r.ready(); await h.wait('go'); await g.wait('go'); C.check('N both ready for it: the start, on that track', h.S.track === 4 && g.S.track === 4 && h.S.start === g.S.start);
      say(h, VMSG.TRACK, 0, 1); await sleep(400); C.check('N once the start is called it is too late', g.got('track').length === 1 && g.S.track === 4); h.bye(); g.bye();
      /* asleep, and gone */
      const c2 = code(), h2 = await join({ code: c2, as: 'host' }); h2.r.choose((h2.S.track + 2) % SET.length); h2.r.choose((h2.S.track + 1) % SET.length); const want = h2.S.track; await sleep(13500);
      const g2 = await join({ code: c2 }); C.check('N chosen, and then thirteen silent seconds, the room asleep: the friend is shown it', g2.S.track === want, [want, g2.S.track]); g2.bye(); await sleep(300);
      h2.r.choose((want + 1) % SET.length); await sleep(200); h2.cut(); await sleep(13500); const g3 = await join({ code: c2 }), next = (want + 1) % SET.length; C.check('N chosen, and then the line gone and the room asleep: shown it too, the host away', g3.S.track === next && g3.S.seats[0].here === false, [next, g3.S.track]);
      const h3 = await join({ code: c2, key: h2.key, token: h2.S.token, as: 'host' }); C.check('N and the host\'s page, loaded again, has it back', h3.S.seat === 0 && h3.S.track === next, h3.S.track); h3.bye(); g3.bye();
      const old = await connect(d.origin.replace('http', 'ws') + VS.RACE + '?as=host&code=' + code()); old.send(JSON.stringify({ t: 'hello', v: 1, key: key() })); await until(() => old.json('no').length, 3000); C.check('N a page from before the track could be chosen is told that it is old', old.json('no').length === 1 && old.json('no')[0].why === 'old'); old.close();
    }
    if (on('K')) {
      console.log('\nK  finding somebody');
      const quiet = () => sleep(VS.CALLS_GAP_MS + 200);   // so that the next call is one everybody hears
      const w = finder(d.origin), x = finder(d.origin), y = finder(d.origin); await w.wait('state', 5000, 2); await sleep(600);
      w.f.seek(true); await x.wait('call'); await y.wait('call'); C.check('K one looks for a race: everybody else hears it once, by a made up name, and it does not hear itself', x.got('call').length === 1 && y.got('call')[0].name === w.S.name && !w.got('call').length, x.got('call'));
      w.f.seek(false); await x.wait('gone'); C.check('K it stops looking: the call is taken back', x.got('gone')[0].id === w.S.id && x.S.calls.size === 0);
      w.f.seek(true); await sleep(400); C.check('K looking again within a minute calls nobody again', x.got('call').length === 1);
      const z = finder(d.origin); await z.wait('call'); C.check('K a page opened meanwhile hears who is waiting', z.got('call')[0].name === w.S.name);
      /* z answers: w is asked, says no */
      z.f.yes(z.got('call')[0].id); await w.wait('offer'); await z.wait('offer'); C.check('K a call answered: the caller is asked, with the other\'s yes already given', w.got('offer')[0].name === z.S.name && w.got('offer')[0].them === true && z.got('offer')[0].me === true, w.got('offer')[0]);
      w.f.seek(true, 4); w.f.no(z.S.id); await z.wait('no'); C.check('K a no is told', z.got('no')[0].why === 'no');
      /* x looks too: the two who are waiting are offered each other, once */
      x.f.seek(true, 1); await x.wait('offer'); await w.wait('offer', 4000, 2); C.check('K two looking at once are offered each other', w.got('offer')[1].id === x.S.id && x.got('offer')[0].id === w.S.id && !x.got('offer')[0].them);
      w.f.yes(x.S.id); await x.wait('yes'); C.check('K one yes is told and starts nothing', !w.got('match').length); x.f.yes(w.S.id); await w.wait('match'); await x.wait('match');
      const m = w.got('match')[0]; C.check('K two make a race: the same code, each other\'s name', m.code === x.got('match')[0].code && m.name === x.S.name && R.isCode(m.code), m);
      C.check('K on the track of the one who has been looking longer, for both', m.track === 4 && x.got('match')[0].track === 4, [m.track, x.got('match')[0].track]);
      const a = player(d.origin, { code: m.code, as: 'match', key: w.key, track: m.track }), b = player(d.origin, { code: m.code, as: 'match', key: x.key, track: m.track }); await a.wait('hi'); await b.wait('hi'); a.r.ready(); b.r.ready(); await a.wait('go'); await b.wait('go'); C.check('K and both are in it, under those names, on that track', a.S.start === b.S.start && a.S.track === 4 && b.S.track === 4 && a.S.kind === 'match' && [a, b].every(P => P.S.seats.every(Boolean)) && a.S.seats[1 - a.S.seat].name === x.S.name); a.bye(); b.bye();
      /* looking and not looking, over and over */
      { await quiet(); const loud = finder(d.origin), ear = finder(d.origin); await sleep(700); for (let i = 0; i < 25; i++) { loud.f.seek(true); loud.f.seek(false); } await sleep(700); const n = ear.got('call').length + ear.got('gone').length; C.check('K somebody looking and not looking fifty times is heard once: ' + n + ' messages', n === 2, n); loud.stop(); await sleep(300);
        /* one script under many names */
        await quiet(); ear.log.length = 0; for (let i = 0; i < 20; i++) { const f = finder(d.origin); await until(() => f.S.state === 'in'); f.f.seek(true); await sleep(30); f.stop(); } await sleep(400); C.check('K twenty names calling within a second or two are one call', ear.got('call').length === 1, ear.got('call').length); ear.stop(); await sleep(300); }
      /* an offer let go by, with nobody's hand free to press it */
      const p1 = finder(d.origin), p2 = finder(d.origin); await sleep(700); p1.f.seek(true); p2.f.seek(true); await p1.wait('offer'); await p2.wait('offer'); p1.f.later(p2.S.id); await p2.wait('no'); await sleep(900);
      C.check('K an offer that ran out is told, and is not made again in that run', p2.got('no')[0].why === 'late' && p1.got('offer').length === 1 && p2.got('offer').length === 1, [p1.got('offer').length, p2.got('offer').length]);
      p1.f.again(); await sleep(600); const early = p1.got('offer').length; p2.f.again(); await p1.wait('offer', 4000, 2); C.check('K once both their runs have ended it is made again', early === 1 && p1.got('offer').length === 2 && p2.got('offer').length === 2, [early, p1.got('offer').length]);
      p1.f.no(p2.S.id); await p2.wait('no', 4000, 2); p1.f.again(); p2.f.again(); await sleep(900); C.check('K but a no is a no, however many runs end', p1.got('offer').length === 2 && p2.got('offer').length === 2); p1.stop(); p2.stop();
      /* the same person twice */
      const s1 = finder(d.origin, { key: w.key }), s2 = finder(d.origin, { key: w.key }); await sleep(800); s1.f.seek(true); s2.f.seek(true); await sleep(700); C.check('K one person on two pages is not offered to themselves, nor called', !s1.got('offer').some(o => o.id === s2.S.id) && !s2.got('offer').some(o => o.id === s1.S.id) && !s2.got('call').some(o => o.id === s1.S.id));
      for (const q of [w, x, y, z, s1, s2]) q.stop();
      if (on('I')) {
        const crowd = []; for (let i = 0; i < VS.FIND_MAX + 25; i += 25) crowd.push(...await Promise.all(Array.from({ length: 25 }, () => connect(d.origin.replace('http', 'ws') + VS.FIND))));
        await sleep(2000);   // the silent ones let go to make room have yet to hear of it
        const inn = crowd.filter(s => s.opened && !s.closed).length; C.check('I at most ' + VS.FIND_MAX + ' pages at the place people are found: ' + inn + ' of ' + crowd.length + ' that say nothing are there', inn <= VS.FIND_MAX && inn > VS.FIND_MAX / 2, inn);
        await sleep(10500); const honest = finder(d.origin); await until(() => honest.S.state === 'in', 8000); C.check('I and after ten seconds of saying nothing they make room for a page that does', honest.S.state === 'in', honest.S.state); honest.stop(); for (const s of crowd) s.close();
      }
    }
  } catch (e) { C.check('no throw: ' + (e.stack || e).toString().slice(0, 500), false); } finally { for (const p of all) p.cut(); await d.stop(); fs.rmSync(store, { recursive: true, force: true }); }
}

if (on('H')) {
  console.log('\nH  the room restarted in the middle of a race');
  const store = freshStore(); let d = await startDev(8863, { ROOMS_OPEN: 'true' }, { persist: store });
  try {
    const F0 = 45000, two = await pair(d.origin), lone = await pair(d.origin), { a, b } = two, runTo = (P, ms) => P.drive(t => Math.min(SET[P.S.track].metres, t / ms * SET[P.S.track].metres));
    runTo(a, F0); runTo(b, F0 + 600); runTo(lone.a, F0); runTo(lone.b, F0);
    await sleep(Math.max(0, a.S.startAt + 2500 - performance.now()));
    const was = a.S.startAt, t0 = Date.now(); await d.stop(); lone.b.cut();   // one of the second pair never comes back
    d = await startDev(8863, { ROOMS_OPEN: 'true' }, { persist: store }); const down = (Date.now() - t0) / 1000;
    await a.wait('hi', 20000, 2); await b.wait('hi', 20000, 2);
    C.check('H down for ' + down.toFixed(1) + ' s, both back in their seats by themselves, the race and its start as they were', a.S.state === 'in' && b.S.state === 'in' && a.S.startAt === was && !a.S.verdict, { a: a.S.state, b: b.S.state });
    await sleep(Math.max(0, a.S.startAt + F0 - performance.now())); a.r.finish(F0); await sleep(600); b.r.finish(F0 + 600); await b.wait('verdict', 5000); await a.wait('home', 5000);
    C.check('H and it is decided as if nothing had happened', won(a) === true && won(b) === false && a.S.verdict.margin === 600, a.S.verdict);
    lone.a.r.finish(F0 + 700); await lone.a.wait('verdict', 8000);
    C.check('H the one whose opponent never came back: called off, nobody given a loss', lone.a.S.verdict.win === -2 && lone.a.S.verdict.why === 'cut', lone.a.S.verdict);
    a.bye(); b.bye(); lone.a.bye(); await sleep(1500); const kept = stored(store).races, late = player(d.origin, { code: lone.code, token: lone.b.S.token, key: lone.b.key }); await late.wait('hi');
    C.check('H the room is kept for them all the same, and they hear it when they do come back', kept === 1 && late.S.over && late.S.verdict && late.S.verdict.win === -2 && late.S.verdict.why === 'cut', { kept, verdict: late.S.verdict }); late.bye(); await sleep(1500); const s = stored(store); C.check('H nothing left on the disk', s.races === 0 && s.open === 0, s);
    /* a day's races are spent */
    await d.stop(); const wrote = setTally(store, VS.RACES_DAY - 1); d = await startDev(8863, { ROOMS_OPEN: 'true' }, { persist: store });
    const last = player(d.origin, { code: code(), as: 'host' }); await last.wait('hi'); const more = player(d.origin, { code: code(), as: 'host' }); await more.wait('no'); C.check('H race ' + VS.RACES_DAY + ' of a day opens and the next is told that was all for today', wrote && last.S.state === 'in' && more.S.why === 'day', [last.S.state, more.S.why]); last.bye(); more.stop();
    await d.stop(); setTally(store, 5, VS.DAY_SECS); d = await startDev(8863, { ROOMS_OPEN: 'true' }, { persist: store }); const tired = player(d.origin, { code: code(), as: 'host' }); await tired.wait('no'); C.check('H and so when the day\'s seconds of racing are spent', tired.S.why === 'day', tired.S.why); tired.stop();
    await d.stop(); setTally(store, 5, 100); d = await startDev(8863, { ROOMS_OPEN: 'true' }, { persist: store }); { const { a: p, b: q } = await pair(d.origin); await sleep(Math.max(0, p.S.startAt + 1500 - performance.now())); p.bye(); q.bye(); await sleep(1200); const n = tally(store); C.check('H a race adds the seconds it was driven for: ' + (n.secs - 100), n.n === 6 && n.secs >= 105 && n.secs <= 112, n); }
  } catch (e) { C.check('no throw: ' + (e.stack || e).toString().slice(0, 500), false); } finally { await d.stop(); fs.rmSync(store, { recursive: true, force: true }); }
}
process.exit(C.done() ? 0 : 1);
