/* A LINE THAT STALLS, DROPS OR COMES BACK ELSEWHERE (briefs/VERSUS.md),
   and one player in two windows: the faults the independent test of 24
   December 2026 found, each played again with its answer known. The real
   Worker, the game's own client (src/versus/client.js) and players that
   say exactly what they are told to (bend.js).

   A  a look away in the count: both are told the start is off, and both
      get another, the same instant
   B  the one first home has its line stalled as it crosses, the socket
      alive: the right winner, by 30, 300 and 1000 ms, up to six seconds;
      with the game's own client and with a phone that never notices.
      Known answer: over the wait there is (VS.HOLD_GONE_MS) the other is
      given it
   C  the network out for 2 to 8 s in the race: never lost by it. Known
      answer: 11 s is
   D  the room restarted between the two finishes: the first across still
      wins, back at once or 3 s later; never back, nobody has lost
   E  the winner leaves while the other's line is down: the other hears
      who won all the same
   F  the phone changes network, the old connection silent and never
      closed: noticed, and the race goes on
   G  two windows: before the race the newest has the seat and the older
      stops for good (no fight for it); in the race the newer is sent
      back; after it, it is told how it went, and may race again
   H  a friend who opened the link and went: the next to open it has the
      seat after some seconds, and not before
   I  a stranger who never comes: said within VS.MEET_MS
   J  no store is worn out: a socket that says AWAY and BACK as fast as it
      may writes nothing
   K  claims made up by a phone whose places are honest never win
   L  one who was looking for a race and went without a word (no ping since)
      is offered to nobody. Known answer: one who still pings is

   node game/test/versus/line.js [--only BC]     (from crazygames/) */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { startDev, freshStore, checker, player, pair, finder, code, key, sleep, until, VS, SET } from './lib.js';
import { connect } from '../live/lib.js';
import { raw, rawPair, bendProxy } from './bend.js';
import * as R from '../../src/versus/rules.js';

const args = process.argv.slice(2), ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : 'ABCDEFGHIJKL', on = l => ONLY.includes(l);
const C = checker('line'), PORT = 8871, F0 = 35000, store = freshStore(), px = [], jobs = [];
let d = await startDev(PORT, { ROOMS_OPEN: 'true' }, { persist: store }), nextPort = 9001;
const O = 'http://127.0.0.1:' + PORT, proxy = async o => { const p = await bendProxy(nextPort++, PORT, o); px.push(p); return p; };
const job = (l, f) => { if (on(l)) jobs.push(f().catch(e => C.check(l + ' no throw: ' + (e.stack || e).toString().slice(0, 300), false))); };
const flush = async () => { await Promise.all(jobs); jobs.length = 0; };
const at = (P, ms) => sleep(Math.max(0, P.start + ms - Date.now())), at2 = (P, ms) => sleep(Math.max(0, P.S.startAt + ms - performance.now()));   // a raw player's clock, and the game's client's
const M = P => SET[P.S.track].metres, runTo = (P, ms) => P.drive(t => Math.min(M(P) + 40, M(P) * t / ms));
const vd = P => { const v = P.last('verdict') || (P.last('hi') && P.last('hi').verdict); return v ? { win: v.win, why: v.why } : null; };
try {
  if (on('A')) for (const [who, wait, back] of [['guest', 1500, 1200], ['host', 1500, 1200], ['guest', 2500, 2500], ['host', 700, 60]]) job('A', async () => {
    const x = await pair(O), P = who === 'host' ? x.a : x.b, Q = who === 'host' ? x.b : x.a, was = P.S.start;
    await sleep(wait); P.r.hide(); await sleep(back); P.r.show(); await sleep(700);
    const told = [P.got('off').length, Q.got('off').length], mine = P.got('off')[0], theirs = Q.got('off')[0];
    P.r.ready(); Q.r.ready(); await P.wait('go', 5000, 2); await Q.wait('go', 5000, 2);
    C.check('A the ' + who + ' looks away for ' + back + ' ms, ' + wait + ' ms into the count: both told, whose doing it was, and both given the same new start', told[0] === 1 && told[1] === 1 && mine.me === true && theirs.me === false && P.S.start > was && P.S.start === Q.S.start, { told, start: P.S.start - was });
    P.bye(); Q.bye();
  });
  if (on('B')) {
    for (const hold of [1000, 1600, 2400, 3200, 4500, 6000]) for (const by of [30, 300, 1000]) {
      job('B', async () => {   // a phone that never notices: everything comes at once when the stall ends
        const p = await proxy({ up: 10, down: 10 }), { a, b } = await rawPair(O, { originA: p.origin }); a.drive(F0); b.drive(F0 + by);
        await at(a, F0 - 80); p.hold('up'); setTimeout(() => p.release('up'), hold + 80); await at(a, F0); a.fin(F0); await at(b, F0 + by); b.fin(F0 + by);
        await b.wait('verdict', 16000); await a.wait('verdict', 9000); C.check('B first by ' + by + ' ms, its line stalled ' + hold + ' ms from just before the finish: wins, on both', vd(a) && vd(b) && vd(a).win === 0 && vd(b).win === 0, { a: vd(a), b: vd(b), waited: b.last('verdict') && b.last('verdict').at - b.start - F0 - by }); a.close(); b.close();
      });
      if (by !== 300) job('B', async () => {   // the game's own client, which opens a new socket when the old one falls silent
        const p = await proxy({ up: 10, down: 10 }), x = await pair(O, { originB: p.origin }), { a, b } = x; runTo(b, F0); runTo(a, F0 + by);
        await at2(b, F0 - 80); p.hold('up'); setTimeout(() => p.release('up'), hold + 80); await at2(b, F0); b.r.finish(F0); await at2(a, F0 + by); a.r.finish(F0 + by);
        await a.wait('verdict', 16000); await b.wait('verdict', 9000); C.check('B the game\'s own client, first by ' + by + ' ms, stalled ' + hold + ' ms: wins, on both', a.S.verdict && b.S.verdict && a.S.verdict.won === false && b.S.verdict.won === true, { a: a.S.verdict && a.S.verdict.win, b: b.S.verdict && b.S.verdict.win, dead: b.r.link.dead }); a.bye(); b.bye();
      });
    }
    job('B', async () => { const p = await proxy({ up: 10, down: 10 }), { a, b } = await rawPair(O, { originA: p.origin }); a.drive(F0); b.drive(F0 + 300); await at(a, F0 - 80); p.hold('up'); await at(a, F0); a.fin(F0); await at(b, F0 + 300); b.fin(F0 + 300); await b.wait('verdict', 16000); const w = b.last('verdict').at - b.start - F0; C.check('B known answer: a line that stays down past the wait loses it, ' + (w / 1000).toFixed(1) + ' s after the finish', vd(b).win === 1 && w > VS.HOLD_GONE_MS - 600 && w < VS.HOLD_GONE_MS + 900, vd(b)); p.release('up'); a.close(); b.close(); });
  }
  if (on('C')) for (const out of [2000, 4000, 5000, 6000, 7000, 8000, 11000]) for (let k = 0; k < (out === 11000 ? 1 : 3); k++) job('C', async () => {
    const p = await proxy({ up: 5, down: 5 }), x = await pair(O, { originB: p.origin }), { a, b } = x; runTo(a, F0); runTo(b, F0 + 200);
    await at2(b, 5000 + k * 350); p.refuse = true; p.cut(); setTimeout(() => { p.refuse = false; }, out); await sleep(out + 5000);
    const lost = a.got('out').length > 0; C.check((out > VS.KEEP_MS ? 'C known answer: ' : 'C ') + 'the network out for ' + out / 1000 + ' s: ' + (lost ? 'lost' : 'the race goes on, back ' + ((b.got('hi')[1] ? b.got('hi')[1].at : 0) - b.got('state').find(e => e.state === 'retry').at - out) + ' ms after it came back'), lost === out > VS.KEEP_MS && (lost || b.S.state === 'in'), b.S.state); a.bye(); b.bye();
  });
  if (on('F')) for (const frozen of [3000, 12000, 25000]) job('F', async () => {
    const p = await proxy({ up: 5, down: 5 }), x = await pair(O, { originB: p.origin }), { a, b } = x; runTo(a, F0); runTo(b, F0 - 500); await at2(b, frozen); const n = p.count, t0 = Date.now(); p.freeze(); await b.wait('hi', 9000, 2); const took = Date.now() - t0;
    C.check('F the phone changes network ' + frozen / 1000 + ' s in: a new connection after ' + took + ' ms, nothing lost', p.count > n && took < 5000 && !a.got('out').length && b.S.state === 'in', b.S.state);
    await at2(b, F0 - 500); b.r.finish(F0 - 500); await at2(a, F0); a.r.finish(F0); await a.wait('verdict', 9000); C.check('F and it wins from there', a.S.verdict && a.S.verdict.won === false && b.S.verdict && b.S.verdict.won === true, a.S.verdict); a.bye(); b.bye();
  });
  job('E', async () => {
    const { a, b, code: c } = await rawPair(O); a.drive(F0); b.drive(F0 + 800); await at(a, F0); a.fin(F0); await a.wait('verdict'); await at(b, F0 + 800); b.fin(F0 + 800); await sleep(30); b.close(); await sleep(400); a.halt(); a.send([R.VMSG.BYE]); await sleep(1000);
    const b2 = raw(O, { code: c, token: b.token, key: b.key }); await until(() => b2.got('hi').length || b2.got('no').length); const h = b2.last('hi');
    C.check('E the second home, its line down 30 ms after its claim, the winner gone at once: back a second later it hears who won, and its own time', h && h.over && h.verdict && h.verdict.win === 0 && h.seats[1].ms === F0 + 800, h ? h.verdict : b2.last('no')); b2.send([R.VMSG.BYE]); await sleep(300);
    const c2 = raw(O, { code: c, token: b.token, key: b.key }); await until(() => c2.got('hi').length || c2.got('no').length); C.check('E and once it has said goodbye too, the race is gone', !!c2.last('no') && c2.last('no').why === 'gone', c2.last('no')); c2.close();
  });
  job('G', async () => {
    const x = await pair(O, { ready: false }), { a, b, code: c } = x;
    /* before the race: a newer window of the guest's */
    const b2 = player(O, { code: c, key: b.key }); await b2.wait('hi'); await b.wait('no');
    C.check('G before the race a newer window has the seat, whoever\'s it is, and the older one is told it moved', b2.S.seat === 1 && b.S.why === 'moved' && b.S.state === 'over' && a.S.seats[1].here === true, [b2.S.seat, b.S.why]);
    /* the same token in both, as when a tab is duplicated */
    const a2 = player(O, { code: c, key: a.key, token: a.S.token }); await a2.wait('hi'); await a.wait('no'); const n = [a2.got('hi').length, a.got('hi').length]; await sleep(6000);
    C.check('G two windows with one token: the older stops for good, nobody throws anybody out again', a.S.why === 'moved' && a2.S.state === 'in' && a2.got('hi').length === n[0] && a.got('hi').length === n[1], [a2.got('hi').length, a.got('hi').length]);
    a2.r.ready(); b2.r.ready(); await a2.wait('go'); await b2.wait('go'); runTo(a2, F0); runTo(b2, F0 + 300);
    /* a newer window in the count takes the seat, and the count begins again */
    const b3 = player(O, { code: c, key: b.key }); await b3.wait('hi'); await a2.wait('off'); await until(() => b2.S.why === 'moved', 3000); C.check('G in the count: the same, and the count is called off', b3.S.seat === 1 && !b3.S.start && b2.S.why === 'moved'); b2.stopDriving(); b3.r.ready(); a2.r.ready(); await b3.wait('go'); await a2.wait('go', 5000, 2); runTo(b3, F0 + 300);
    await at2(a2, 4000); const b4 = player(O, { code: c, key: b.key }); await b4.wait('no'); C.check('G in the race the newer window is told it is on in the other, which races on', b4.S.why === 'playing' && b3.S.state === 'in' && !a2.got('out').length, b4.S.why);
    await at2(a2, F0); a2.r.finish(F0); await at2(b3, F0 + 300); b3.r.finish(F0 + 300); await b3.wait('home', 5000);
    const b5 = player(O, { code: c, key: b.key }); await b5.wait('hi'); C.check('G after it the newer window hears how it went', b5.S.over && b5.S.verdict && b5.S.verdict.won === false && b5.S.verdict.margin === 300, b5.S.verdict);
    b5.r.again(); a2.r.again(); await b5.wait('next', 4000); await a2.wait('next', 4000); C.check('G and may race again from there', b5.S.n === 1 && a2.S.n === 1 && b5.S.track === a2.S.track); b5.bye(); a2.bye();
  });
  /* a window whose line was down when another took its place was never told so */
  job('G', async () => {
    const p = await proxy({ up: 5, down: 5 }), x = await pair(O, { ready: false, originB: p.origin }), { a, b, code: c } = x;
    p.refuse = true; p.cut(); await sleep(600); const b2 = player(O, { code: c, key: b.key }); await b2.wait('hi'); p.refuse = false; await b.wait('no', 12000);
    C.check('G an older window, its line down while a newer one took the seat, comes back: told it moved, and the newer one keeps the seat', b.S.why === 'moved' && b2.S.state === 'in' && b2.got('no').length === 0 && a.S.seats[1].here === true, [b.S.why, b2.S.state]);
    /* and it may take the race back, as RACE HERE INSTEAD does: a new page */
    const b3 = player(O, { code: c, key: b.key, token: b.S.token }); await b3.wait('hi'); await b2.wait('no'); C.check('G and it has it back by asking', b3.S.seat === 1 && b2.S.why === 'moved', b2.S.why); a.bye(); b3.bye();
  });
  job('G', async () => {
    const p = await proxy({ up: 5, down: 5 }), x = await pair(O, { originB: p.origin }), { a, b, code: c } = x; runTo(a, F0 + 400); runTo(b, F0); await at2(b, 6000);
    p.refuse = true; p.cut(); await sleep(500); const b2 = player(O, { code: c, key: b.key }); await b2.wait('no'); await sleep(1500); p.refuse = false; await b.wait('hi', 9000, 2);
    C.check('G the link opened again while the car\'s own line is down: sent back to it, and the race goes on', b2.S.why === 'playing' && b.S.state === 'in' && !a.got('out').length, [b2.S.why, b.S.state]);
    await at2(b, F0); b.r.finish(F0); await at2(a, F0 + 400); a.r.finish(F0 + 400); await a.wait('verdict', 9000); C.check('G and it wins from there', a.S.verdict && a.S.verdict.won === false && b.S.verdict && b.S.verdict.won === true, a.S.verdict); a.bye(); b.bye();
  });
  /* a page loaded again in the middle of the race has no car: it says so, and the other wins at the line */
  job('G', async () => {
    const x = await pair(O), { a, b, code: c } = x; runTo(a, F0); runTo(b, F0 + 400); await at2(b, 5000); b.r.drop(); await sleep(800);
    const b2 = player(O, { code: c, key: b.key, token: b.S.token }); await b2.wait('hi'); C.check('G the page loaded again in the race: let in, with a race under way', !!b2.S.start, b2.S.why); b2.r.leave(); await a.wait('out', 4000); C.check('G and it goes: the other is told', a.got('out').length === 1, a.S.why); a.bye();
  });
  job('H', async () => {
    const x = await pair(O, { ready: false }), { a, b, code: c } = x; await until(() => a.S.seats[1]); const first = a.S.seats[1].name; b.r.hide(); await sleep(1500);
    const early = player(O, { code: c }); await early.wait('no'); C.check('H a friend looks away for a second and a half: the seat is still theirs', early.S.why === 'full', early.S.why);
    await sleep(VS.STAND_IN_MS); const third = player(O, { code: c }); await third.wait('hi'); await b.wait('no'); await until(() => a.S.seats[1] && a.S.seats[1].name !== first);
    C.check('H after ' + VS.STAND_IN_MS / 1000 + ' s the next to open the link has it: the host hears the new name, and the one who went that it is full', third.S.seat === 1 && a.S.seats[1].name === third.S.seats[1].name && b.S.why === 'full', [a.S.seats[1].name, b.S.why]);
    a.r.ready(); third.r.ready(); C.check('H and they race', !!(await a.wait('go')) && !!(await third.wait('go'))); a.bye(); third.bye();
  });
  job('I', async () => { const a = player(O, { code: code(), as: 'match' }); await a.wait('hi'); a.r.ready(); const t0 = Date.now(); await a.wait('end', VS.MEET_MS + 5000); const s = (Date.now() - t0) / 1000; C.check('I a stranger who never comes: over after ' + s.toFixed(1) + ' s, and said to be that', a.S.why === 'noshow' && Math.abs(s - VS.MEET_MS / 1000) < 2, a.S.why); });
  for (const [what, f] of [
    ['two seconds behind, on seeing the other over the line, claims to have been there 5 ms before', async (a, b) => { a.drive(F0 + 2000); await until(() => a.got('bin').some(m => { const p = R.decodeVPose(m.b); return p && p.dist >= SET[a.track].metres; }), 60000); a.fin(F0 - 5); void b; }],
    ['the same, having said AWAY and BACK all race to be believed late', async a => { a.drive(F0 + 2000); await at(a, 500); const id = setInterval(() => { a.send([R.VMSG.AWAY]); a.send([R.VMSG.BACK]); }, 400); await until(() => a.got('bin').some(m => { const p = R.decodeVPose(m.b); return p && p.dist >= SET[a.track].metres; }), 60000); clearInterval(id); a.fin(SET[a.track].floor); }],
    ['claims the quickest time there is before the other is home', async a => { a.drive(F0 + 2000); await at(a, SET[a.track].floor); a.fin(SET[a.track].floor); }],
  ]) job('K', async () => { const { a, b } = await rawPair(O); b.drive(F0); f(a, b); await at(b, F0); b.fin(F0); await b.wait('verdict', 12000); const v = b.last('verdict'); C.check('K a phone ' + what + ': does not win', v && v.win === 1, v && v.ms); a.close(); b.close(); });
  job('L', async () => {
    const quiet = async ping => { const s = await connect(O.replace('http', 'ws') + VS.FIND); s.send(JSON.stringify({ t: 'hello', v: VS.TALK, key: key('gone') })); await until(() => s.json('hi').length); s.send(new Uint8Array([R.VMSG.SEEK])); if (ping) s.timer = setInterval(() => s.send('ping'), 40000); return s; };
    const gone = await quiet(false); await sleep(VS.FIND_STALE_MS + 1500); const a = finder(O); await a.wait('state', 5000, 2); a.f.seek(true); await sleep(1200); C.check('L gone without a word ' + Math.round(VS.FIND_STALE_MS / 1000) + ' s ago: not offered, nor called', !a.got('offer').length && !a.got('call').length && !gone.closed, [a.got('offer').length, a.got('call').length]); a.stop(); gone.close();
  });
  job('L', async () => {
    if (ONLY !== 'L') await sleep(VS.FIND_STALE_MS + 9000);   // after the other: the two would find each other
    else await sleep(4000);
    const s = await connect(O.replace('http', 'ws') + VS.FIND); s.send(JSON.stringify({ t: 'hello', v: VS.TALK, key: key('here') })); await until(() => s.json('hi').length); s.send(new Uint8Array([R.VMSG.SEEK])); const b = finder(O); await b.wait('state', 5000, 2); b.f.seek(true); await b.wait('offer', 3000); C.check('L known answer: one who is there is offered', b.got('offer').length === 1); b.stop(); s.close();
  });
  await flush();
  if (on('J')) {
    const { a, b, code: c } = await rawPair(O, { ready: false }); await sleep(500);
    const file = () => { const root = path.join(store, 'v3', 'do'), { DatabaseSync } = createRequire(import.meta.url)('node:sqlite'); for (const dir of fs.readdirSync(root)) if (/Races/.test(dir)) for (const f of fs.readdirSync(path.join(root, dir))) if (f.endsWith('.sqlite')) { const db = new DatabaseSync(path.join(root, dir, f), { readOnly: true }), has = db.prepare("SELECT 1 FROM sqlite_master WHERE name = '_cf_KV'").get(), row = has && db.prepare('SELECT value FROM _cf_KV LIMIT 1').get(); db.close(); if (row && Buffer.from(row.value).includes(c)) return path.join(root, dir, f); } return null; };
    const f = file(), size = () => { const w = f + '-wal'; return (fs.existsSync(w) ? fs.statSync(w).size : 0) + fs.statSync(f).size; }, was = f && size();
    for (let i = 0; i < 100; i++) { a.send([R.VMSG.AWAY]); a.send([R.VMSG.READY, 0, a.track]); a.send([R.VMSG.BACK]); if (i % 10 === 9) await sleep(1000); } await sleep(500);
    C.check('J three hundred times away, ready and back: the socket is still there and the store has not grown', !!f && !a.closed && size() === was, { was, now: f && size(), closed: a.closed });
    b.ready(); a.send([R.VMSG.BACK]); a.ready(); await a.wait('go'); await sleep(300); C.check('J known answer: a start is written', size() > was, { was, now: size() }); a.close(); b.close();
  }
  if (on('D')) for (const [what, gone] of [['back at once', 0], ['back 3 s after the room is up again', 3000], ['never back', null]]) {
    const x = await rawPair(O), { a, b } = x; a.drive(F0); b.drive(F0 - 60); await at(a, F0); a.fin(F0); await sleep(120); a.halt(); b.halt(); await d.stop(); d = await startDev(PORT, { ROOMS_OPEN: 'true' }, { persist: store });
    const a2 = raw(O, { code: x.code, token: a.token, key: a.key }); await a2.wait('hi'); let b2 = null;
    if (gone !== null) { await sleep(gone); b2 = raw(O, { code: x.code, token: b.token, key: b.key }); await b2.wait('hi'); b2.fin(F0 - 60); }
    await until(() => vd(a2), VS.KEEP_CUT_MS + 6000); await sleep(300);
    C.check('D the room restarted between the finishes, the one truly first by 60 ms ' + what + ': ' + (gone === null ? 'nobody has lost' : 'wins, on both'), gone === null ? vd(a2) && vd(a2).win === -2 && vd(a2).why === 'cut' : vd(a2) && vd(a2).win === 1 && vd(b2) && vd(b2).win === 1, { a: vd(a2), b: b2 && vd(b2) }); a2.close(); if (b2) b2.close();
  }
} catch (e) { C.check('no throw: ' + (e.stack || e).toString().slice(0, 500), false); } finally { for (const p of px) await p.close(); await d.stop(); fs.rmSync(store, { recursive: true, force: true }); }
process.exit(C.done() ? 0 : 1);
