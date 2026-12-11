/* SCRIPTED SESSIONS AGAINST THE REAL ROOM (briefs/PARK-LIVE.md "Testing
   in this sandbox" and "Cost to report, measured"). Node clients run the
   game's own live client (src/live/client.js), each fed by the park's
   loan driven by the park's scripted hands (driver.js), in real time,
   against the Worker and room under wrangler dev.

     rate       ten players for RATE_S seconds, then one alone: messages a
                second per player (sent, and taken in by the room), the
                bytes, and what that costs per player-hour against the
                Workers Free and Paid allowances (Cloudflare's Durable
                Objects pricing page, read 11 December 2026)
     interp     one sender, one watcher, through the delay proxy at 20,
                150 and 300 ms round trip each way (one link at a time):
                how far the watcher's car is from the sender's true path,
                and from where the sender truly is at that moment
     reconnect  four players live; the room's process is stopped and
                started again (as every deploy restarts every room): each
                is live again by itself, in the same room, nobody is said
                to have left or joined, and the cars stay drawn throughout

   node game/test/live/session.js [rate|interp|reconnect]   (all three without) */
import { startDev, sleep, until, checker } from './lib.js';
import { startProxy } from './proxy.js';
import { createDriver, LINES } from './driver.js';
import { createLive } from '../../src/live/client.js';

const which = process.argv[2] || 'all';
const C = checker('session' + (which === 'all' ? '' : '-' + which));
const out = {};
const RATE_S = +(process.env.RATE_S || 120);

/* the poses of a driven run, made ahead (the hands are too dear to step ten of them in real time in one Node process): every physics step's pose for so many seconds */
const tapes = {};
function tapeFor(line, seconds) {
  if (tapes[line] && tapes[line].length * (1 / 120) >= seconds) return tapes[line];
  const d = createDriver(line), out = [];
  for (let i = 0; i < seconds * 120; i++) { d.step(); out.push(d.pose()); }
  return (tapes[line] = out);
}
/* a player replaying a driven tape in real time, its live client ticked at 60 Hz */
function replayer(origin, tape, name) {
  const live = createLive({ origin, name, look: [5, 4, 2, 1, 0], WebSocket, fetch, now: () => performance.now() });
  let timer = null, t0 = 0;
  return {
    live,
    start() { live.start(); t0 = performance.now(); timer = setInterval(() => { const i = Math.min(tape.length - 1, Math.floor((performance.now() - t0) / 1000 * 120)); live.tick(tape[i]); }, 1000 / 60); },
    stop() { clearInterval(timer); live.stop(); },
  };
}
/* a player: a driver stepped in real time, its live client ticked at 60 Hz, its true path kept */
function player(origin, line, name, keepPath) {
  const d = createDriver(line);
  const events = [];
  const live = createLive({ origin, name, look: [5, 4, 2, 1, 0], WebSocket, fetch, now: () => performance.now(), onEvent: e => events.push(Object.assign({ at: performance.now() }, e)) });
  const path = [];
  let simT = 0, timer = null, t0 = 0;
  return {
    d, live, events, path,
    start() {
      live.start(); t0 = performance.now(); simT = 0;
      timer = setInterval(() => {
        const t = (performance.now() - t0) / 1000;
        while (simT + d.STEP <= t) { d.step(); simT += d.STEP; if (keepPath) { const p = d.pose(); path.push({ t: t0 + simT * 1000, x: p.x, z: p.z }); } }
        live.tick(d.pose());
      }, 1000 / 60);
    },
    stop() { clearInterval(timer); live.stop(); },
  };
}

function nearestOnPath(path, x, z, from, to) {
  let best = Infinity;
  for (let i = Math.max(1, from); i < Math.min(path.length, to); i++) {
    const a = path[i - 1], b = path[i], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const k = L2 > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)) : 0;
    best = Math.min(best, Math.hypot(a.x + dx * k - x, a.z + dz * k - z));
  }
  return best;
}
function stats(v) {
  const s = v.slice().sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(s.length * p))];
  return { n: s.length, p50: +q(0.5).toFixed(3), p95: +q(0.95).toFixed(3), p99: +q(0.99).toFixed(3), worst: +s[s.length - 1].toFixed(3), over1m: s.filter(x => x > 1).length };
}

async function rate() {
  console.log('\nrate: ten players driving and one standing for ' + RATE_S + ' s, then one alone for 60 s');
  const T0 = performance.now();
  for (let i = 0; i < 6; i++) tapeFor(LINES[i], RATE_S + 20);   // before the room starts: making them holds this process for a minute
  console.log('   driven tapes made in ' + ((performance.now() - T0) / 1000).toFixed(1) + ' s');
  const dev = await startDev(8811, { ROOMS_OPEN: 'true' });
  try {
    const ps = [];
    for (let i = 0; i < 10; i++) { const p = replayer(dev.origin, tapeFor(LINES[i % 6], RATE_S + 20).slice((i >> 1) * 600), 'Bot ' + (i + 10)); ps.push(p); p.start(); await sleep(150); }
    /* and an eleventh who stands still the whole time: fewer when still */
    const still = createLive({ origin: dev.origin, name: 'Still 99', look: [0, 0, 0, 0, 0], WebSocket, fetch });
    still.start();
    const stillTimer = setInterval(() => still.tick({ x: 400, z: 400, yaw: 0, speed: 0, slip: 0, steer: 0, flags: 0 }), 1000 / 60);
    await until(() => ps.every(p => p.live.count === 11), 15000);
    C.check('rate: all eleven live in one room', ps.every(p => p.live.count === 11 && p.live.code === ps[0].live.code), ps.map(p => p.live.count + ' ' + p.live.state + ' ' + p.live.code));
    const stillBase = still.S.sent.msgs;
    const base = ps.map(p => Object.assign({}, p.live.S.sent)), gotBase = ps.map(p => p.live.S.got.msgs), t0 = performance.now();
    await sleep(RATE_S * 1000);
    const secs = (performance.now() - t0) / 1000;
    const sent = ps.map((p, i) => ({ msgs: p.live.S.sent.msgs - base[i].msgs, poses: p.live.S.sent.poses - base[i].poses, bytes: p.live.S.sent.bytes - base[i].bytes, got: p.live.S.got.msgs - gotBase[i] }));
    const perPlayer = sent.map(s => s.msgs / secs), mean = perPlayer.reduce((a, b) => a + b, 0) / perPlayer.length;
    const bytesPer = sent.reduce((a, s) => a + s.bytes, 0) / sent.length / secs, gotPer = sent.reduce((a, s) => a + s.got, 0) / sent.length / secs;
    const stillRate = (still.S.sent.msgs - stillBase) / secs;
    clearInterval(stillTimer); still.stop();
    for (const p of ps.slice(1)) p.stop();
    await sleep(1500);
    const lone = ps[0], lb = lone.live.S.sent.msgs, lt = performance.now();
    await sleep(60000);
    const loneRate = (lone.live.S.sent.msgs - lb) / ((performance.now() - lt) / 1000);
    lone.stop();
    /* the cost (Durable Objects pricing, read 11 December 2026): incoming messages bill 20 to a request, outgoing are free; duration is billed on 128 MB while the room is awake. With poses arriving ten times a second the room never sleeps, so the worst case is a room awake all the time it holds two or more */
    const reqPerPlayerHour = mean * 3600 / 20 + 3;   // + health, join and the room's own connection request per visit, about one visit an hour
    const roomGBs = 3600 * 0.128;                    // GB-s for a room awake an hour
    const cost = {
      msgsPerSecondPerPlayer: +mean.toFixed(2), worstPlayer: +Math.max(...perPlayer).toFixed(2), bytesSentPerSecondPerPlayer: +bytesPer.toFixed(0), msgsReceivedPerSecondPerPlayer: +gotPer.toFixed(1),
      loneMsgsPerSecond: +loneRate.toFixed(3), stillAmongOthersMsgsPerSecond: +stillRate.toFixed(3),
      requestsPerPlayerHour: Math.round(reqPerPlayerHour),
      durationGBsPerRoomHour: +roomGBs.toFixed(1),
      durationGBsPerPlayerHour: { alone: 0, two: +(roomGBs / 2).toFixed(1), five: +(roomGBs / 5).toFixed(1), ten: +(roomGBs / 10).toFixed(1), eleven: +(roomGBs / 11).toFixed(1) },
      free: { requestsPerDay: 100000, gbsPerDay: 13000, playerHoursPerDayByRequests: Math.round(100000 / reqPerPlayerHour), roomHoursPerDayByDuration: +(13000 / roomGBs).toFixed(1) },
      paid: { requestsPerMonth: 1e6, gbsPerMonth: 400000, playerHoursPerMonthIncludedByRequests: Math.round(1e6 / reqPerPlayerHour), roomHoursPerMonthIncludedByDuration: Math.round(400000 / roomGBs),
        overUsdPerThousandPlayerHoursRequests: +(reqPerPlayerHour * 1000 / 1e6 * 0.15).toFixed(3), overUsdPerThousandRoomHoursDuration: +(roomGBs * 1000 / 1e6 * 12.5).toFixed(2) },
      seconds: +secs.toFixed(1),
    };
    out.rate = cost;
    console.log(JSON.stringify(cost, null, 1));
    C.check('rate: about ten a second while moving (8 to 11)', mean >= 8 && mean <= 11, mean.toFixed(2));
    C.check('rate: never near the room limit of 30 a second', Math.max(...perPlayer) < 15, Math.max(...perPlayer).toFixed(2));
    C.check('rate: alone, only a ping every 20 s', loneRate <= 0.06, loneRate.toFixed(3));
    C.check('rate: standing still among others, a pose every 2 s (0.4 to 0.6 a second)', stillRate >= 0.4 && stillRate <= 0.6, stillRate.toFixed(3));
  } finally { await dev.stop(); }
}

async function interp() {
  out.interp = {};
  const dev = await startDev(8812, { ROOMS_OPEN: 'true' });
  try {
    for (const rtt of [20, 150, 300]) {
      console.log('\ninterp: ' + rtt + ' ms round trip each way');
      const px = await startProxy(8813, 8812, { rtt, jitter: 0.25, seed: rtt });
      const s = player(px.origin, 'tour', 'Sender', true), w = player(px.origin, 'donut', 'Watcher');
      s.start(); await sleep(300); w.start();
      await until(() => w.live.count === 2 && w.live.others().length, 10000);
      await sleep(2000);
      const path = [], lag = [], delays = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 40000) {
        await sleep(1000 / 60);
        const t = performance.now(), o = w.live.others(t)[0];
        if (!o || o.stale) continue;
        const P = s.path;
        let j = P.length - 1; while (j > 0 && P[j].t > t) j--;
        const back = Math.max(0, j - 120 * 3);
        path.push(nearestOnPath(P, o.x, o.z, back, j + 1));
        lag.push(Math.hypot(P[j].x - o.x, P[j].z - o.z));
        delays.push(o.delay);
      }
      const r = { rtt, path: stats(path), lag: stats(lag), interpDelayMs: stats(delays), senderLaps: s.d.laps };
      out.interp[rtt] = r;
      console.log(JSON.stringify(r));
      if (rtt === 150) C.check('interp 150 ms: drawn within a metre of the true path (99th percentile)', r.path.p99 <= 1, r.path);
      else C.check('interp ' + rtt + ' ms: measured (' + r.path.n + ' samples)', r.path.n > 1000, r.path);
      s.stop(); w.stop(); await px.close(); await sleep(500);
    }
  } finally { await dev.stop(); }
}

async function reconnect() {
  console.log('\nreconnect: four live, the room restarts');
  let dev = await startDev(8814, { ROOMS_OPEN: 'true' });
  const ps = [];
  try {
    for (let i = 0; i < 4; i++) { const p = player(dev.origin, LINES[i], 'Car ' + (i + 20)); ps.push(p); p.start(); await sleep(200); }
    await until(() => ps.every(p => p.live.count === 4 && p.live.others().length === 3), 15000);
    const code = ps[0].live.code;
    C.check('reconnect: four live in one room', ps.every(p => p.live.count === 4 && p.live.code === code), ps.map(p => p.live.count));
    const evBefore = ps.map(p => p.events.length);
    await dev.stop();
    const tDown = performance.now();
    await sleep(300);
    const drawnWhileDown = ps.map(p => p.live.others().length);
    const gone = ps.pop(); gone.stop(); await sleep(50);   // the known answer: one player does not come back (closed the game while the room was down)
    dev = await startDev(8814, { ROOMS_OPEN: 'true' });
    const ok = await until(() => ps.every(p => p.live.state === 'live' && p.live.count === 3), 30000);
    const back = (performance.now() - tDown) / 1000;
    const after = () => ps.map((p, i) => p.events.slice(evBefore[i]).filter(e => e.type === 'join' || e.type === 'left').map(e => e.type + ' ' + e.name));
    C.check('reconnect: the three live again by themselves', !!ok, { seconds: +back.toFixed(1), states: ps.map(p => p.live.state) });
    C.check('reconnect: in the same room', ps.every(p => p.live.code === code), ps.map(p => p.live.code));
    C.check('reconnect: the others stay drawn while the room is down', drawnWhileDown.every(n => n === 3), drawnWhileDown);
    C.check('reconnect: nobody who came back said to have left or joined', after().every(a => a.length === 0), after());
    await sleep(1500);
    const fresh = ps.map(p => p.live.others().filter(o => !o.stale && (o.ahead || 0) < 300).length);
    C.check('reconnect: poses flow again (two fresh cars each)', fresh.every(n => n === 2), fresh);
    await sleep(12000);
    C.check('reconnect: the one who did not come back is said to have left, once, after the quiet time', after().every(a => a.length === 1 && a[0] === 'left ' + 'Car 23'), after());
    out.reconnect = { secondsBackFromStop: +back.toFixed(1) };
  } finally { for (const p of ps) p.stop(); await dev.stop(); }
}

if (which === 'all' || which === 'rate') await rate();
if (which === 'all' || which === 'interp') await interp();
if (which === 'all' || which === 'reconnect') await reconnect();
process.exit(C.done(out) ? 0 : 1);
