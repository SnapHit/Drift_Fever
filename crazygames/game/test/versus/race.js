/* TWO PEOPLE IN ONE RACE (briefs/VERSUS.md, "The shared race"): what each
   phone shows against what the room says.

   A  THE PICTURE AGAINST THE RESULT, in Node: real drives of the scripted
      players on every track of the set, the other car's places sent ten
      times a second through a delay with jitter, and the car this phone
      draws (src/versus/ahead.js) at the moment its own crosses the line.
      How often the picture says the wrong one was first, by delay and by
      how close it was; how far out the drawn car was; the place in the HUD
      against the true one all race long.
      Known answer: the stunt park's way (live/drawn.js draws others 100 ms
      and more in the past) says the wrong one far more often.
   B  TWO REAL PAGES on the real Worker through a delay proxy, 0, 80 and
      200 ms each way with jitter, the same driver in both, so the finish is
      close: one winner, the same on both, always.
   C  the same with one page stalled, one slow at drawing, one hidden for a
      while and one for too long, and one closed.

   node game/test/versus/race.js [--only A] [--each 200] [--shots dir]   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import fs from 'node:fs';
import { startDev, checker, SET, VS, sleep } from './lib.js';
import { openBrowser, openPage } from './pages.js';
import { startProxy } from '../live/proxy.js';
import { createWorld, STEP } from '../../src/physics/world.js';
import { createPlayer } from '../../src/rivals/players.js';
import { createProgress } from '../../src/loop/progress.js';
import { gridStart } from '../../src/rivals/rival.js';
import { trackFor } from '../../src/ground/source.js';
import { careerSpec } from '../../src/loop/modes.js';
import { createBoost } from '../../src/versus/boost.js';
import { versusTune } from '../../src/versus/car.js';
import { createAhead, standing, AHEAD } from '../../src/versus/ahead.js';
import { encodeVPose, decodeVPose } from '../../src/versus/rules.js';
import { poseFlags } from '../../src/live/client.js';

const args = process.argv.slice(2), EACH = args.includes('--each') ? +args[args.indexOf('--each') + 1] : null, ONLY = args.includes('--only') ? args[args.indexOf('--only') + 1] : 'ABC', SHOTS = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (process.env.AHEAD) Object.assign(AHEAD, JSON.parse(process.env.AHEAD));   // the numbers of ahead.js tried
const C = checker('race'), out = {}, N = JSON.parse(fs.readFileSync(new URL('players.json', import.meta.url)));
const med = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }, at = (a, k) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * k))]; };
const rng = s => () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

if (ONLY.includes('A')) {
  console.log('\nA  the picture against the result');
  const q = r => ({ steer: Math.round(r.steer * 1000) / 1000, throttle: Math.round(r.throttle * 100) / 100, brake: 0, handbrake: r.handbrake ? 1 : 0 });
  /* one whole drive, every step of it: places, and when it crossed the line */
  function drive(T, track, kind, side) {
    const start = gridStart(track, side), w = createWorld(Object.assign({}, track, { start }), { tune: versusTune() }), b = createBoost(track), p = createProgress(track, T.laps), d = createPlayer(track, kind, N[T.index][kind]);
    const rows = []; let along = w.along, dist = 0, home = null, k = 0;
    while (k < 100 * 120 && (home === null || k < home / 1000 * 120 + 60)) {
      w.stepWorld(home === null ? q(d.input(w)) : { steer: 0, throttle: 1, brake: 0, handbrake: 0 }); b.step(w); k++;
      let m = w.along - along; if (m < -track.length / 2) m += track.length; else if (m > track.length / 2) m -= track.length; along = w.along; dist += m; p.step(w);
      const c = w.car; rows.push({ t: k * STEP * 1000, x: c.x, z: c.z, yaw: c.yaw, vx: c.wvx, vz: c.wvz, dist, slip: c.slip, steer: c.steer, flags: poseFlags(c), v: c.speed });
      if (home === null && p.state.finished) home = (k - (dist - T.metres) / m) * STEP * 1000;
    }
    return { rows, home };
  }
  const MARGINS = [10, 20, 40, 60, 80, 120, 200, 300, 500], DELAYS = [0, 80, 200], table = {}, park = {}, err = {}, drawn = {}, places = {};
  for (const d of DELAYS) { table[d] = MARGINS.map(() => [0, 0]); park[d] = MARGINS.map(() => [0, 0]); err[d] = []; drawn[d] = []; places[d] = [0, 0, 0, 0]; }
  let seed = 1;
  for (const T of SET) {
    const track = trackFor(careerSpec(T.index)), along0 = track.start.along || 0, D = ['slide', 'mixed', 'grip'].flatMap(k => [drive(T, track, k, 1)]).filter(x => x.home !== null);
    for (const him of D) for (const delay of DELAYS) for (let mi = 0; mi < MARGINS.length; mi++) for (const sign of [-1, 1]) for (let rep = 0; rep < 4; rep++) {
      /* this phone's car crosses `margin` before (+) or after (-) his does: only the instant matters, so his own drive is put on a shifted clock and my crossing is at mine */
      const margin = MARGINS[mi] * sign, mine = him.home - margin, r = rng(seed++ * 7919), one = () => delay * (1 + r() * 0.5);   // each way, up to half as long again at random
      const row = t => him.rows[Math.max(0, Math.min(him.rows.length - 1, Math.round(t / 1000 / STEP) - 1))];
      /* what he sent: each frame of his (60 a second), a place every 100 ms; what came, in order */
      const sent = []; let last = -1e9, came = 0; for (let t = him.home - 4000 + r() * 100; t < him.home + 700; t += 1000 / 60) if (t - last >= 100) { last = t; const s = row(t), at = Math.max(came, t + one() + one() + 2); came = at; sent.push({ at, p: decodeVPose(encodeVPose(s, t)) }); }
      const A = createAhead(track, along0), pose = {}; let k = 0, now = him.home - 3500 + r() * 16, cur = null, crossedAt = null, parkAt = null, off = 0;
      for (; now < Math.max(mine, him.home) + 640; now += 1000 / 60) {
        while (k < sent.length && sent[k].at <= now) { const p = sent[k++].p; p.was = cur; if (cur) cur.was = null; cur = p; }
        if (!cur) continue;
        A.frame(cur, now, 1 / 60, pose);
        if (crossedAt === null && A.state.d >= T.metres) crossedAt = now;
        if (now < him.home) drawn[delay].push(Math.abs(A.state.d - row(now).dist));
        /* the park's way: 100 ms behind the newest that could have come */
        if (parkAt === null) { const seen = sent.filter(s => s.at <= now), t = now - 100 - 2 * delay, i = seen.findIndex(s => s.p.t > t), a = seen[(i < 0 ? seen.length : i) - 1], b = i < 0 ? null : seen[i]; const dd = a ? (b ? a.p.dist + (b.p.dist - a.p.dist) * (t - a.p.t) / (b.p.t - a.p.t) : a.p.dist) : 0; if (dd >= T.metres) parkAt = now; }
      }
      /* the picture: which was over the line first, to this phone's eyes */
      const wrong = (crossedAt === null || crossedAt > mine) !== (margin > 0), wrongP = (parkAt === null || parkAt > mine) !== (margin > 0);
      table[delay][mi][0] += wrong ? 1 : 0; table[delay][mi][1]++; park[delay][mi][0] += wrongP ? 1 : 0; park[delay][mi][1]++;
      if (crossedAt !== null) err[delay].push(crossedAt - him.home);
      void off;
    }
    /* the HUD's place all race long: two whole drives side by side */
    for (const delay of DELAYS) for (const [me, him] of [[D[0], D[D.length - 1]], [D[D.length - 1], D[0]], [D[1], D[0]]]) {
      if (me.home === him.home) continue;   // the one driver twice (on most tracks the mixed player's best numbers are the slider's)
      const r = rng(seed++ * 104729), A = createAhead(track, along0), pose = {}, sent = []; let came = 0, last = -1e9, k = 0, cur = null, was = 0; const one = () => delay * (1 + r() * 0.5), row = (x, t) => x.rows[Math.max(0, Math.min(x.rows.length - 1, Math.round(t / 1000 / STEP) - 1))], end = Math.min(me.home, him.home);
      for (let t = 0; t < end; t += 1000 / 60) if (t - last >= 100) { last = t; const at = Math.max(came, t + one() + one() + 2); came = at; sent.push({ at, p: decodeVPose(encodeVPose(row(him, t), t)) }); }
      for (let now = 500; now < end; now += 1000 / 60) { while (k < sent.length && sent[k].at <= now) { const p = sent[k++].p; p.was = cur; if (cur) cur.was = null; cur = p; } if (!cur) continue; A.frame(cur, now, 1 / 60, pose); const a = row(me, now), b = row(him, now), s = standing(a.dist, A.state.at, a.v, A.state.speed, was); was = s.place; const P = places[delay], lead = a.dist - b.dist; P[1]++; if (Math.abs(lead) > 0.5 && (s.place === 1) !== (lead > 0)) { P[0]++; P[2] = Math.max(P[2], Math.abs(lead)); } }
    }
  }
  const pc = x => (100 * x[0] / x[1]).toFixed(0).padStart(4) + '%';
  console.log('   wrong one first to the eye, by how close the finish was (ms):\n   delay each way ' + MARGINS.map(m => String(m).padStart(5)).join(''));
  for (const d of DELAYS) { console.log('   ' + (d + ' ms').padEnd(14) + table[d].map(pc).join('') + '      drawn car out by ' + med(drawn[d]).toFixed(2) + ' m median, ' + at(drawn[d], 0.95).toFixed(2) + ' at the 95th; its crossing out by ' + med(err[d].map(Math.abs)).toFixed(0) + ' ms median, ' + at(err[d].map(Math.abs), 0.95).toFixed(0) + ' at the 95th; HUD place wrong ' + (100 * places[d][0] / places[d][1]).toFixed(2) + '% of the time, never with more than ' + places[d][2].toFixed(1) + ' m in it'); }
  for (const d of DELAYS) console.log('   ' + ('park, ' + d).padEnd(14) + park[d].map(pc).join(''));
  out.picture = { margins: MARGINS, table, park, places, drawn: Object.fromEntries(DELAYS.map(d => [d, { median: med(drawn[d]), p95: at(drawn[d], 0.95) }])), crossing: Object.fromEntries(DELAYS.map(d => [d, { median: med(err[d].map(Math.abs)), p95: at(err[d].map(Math.abs), 0.95) }])) };
  const share = (t, d, from) => { let a = 0, b = 0; MARGINS.forEach((m, i) => { if (m >= from) { a += t[d][i][0]; b += t[d][i][1]; } }); return a / b; };
  C.check('A at 0 and 80 ms each way the picture never says the wrong one with 120 ms or more in it', share(table, 0, 120) === 0 && share(table, 80, 120) <= 0.01, [share(table, 0, 120), share(table, 80, 120)]);
  C.check('A at 200 ms each way, in under 1 finish in 20 with 120 ms or more in it', share(table, 200, 120) < 0.05, share(table, 200, 120));
  C.check('A the drawn car is where it is, to under half a car (2 m) at the 95th at 80 ms and about a car (5 m) at 200 ms', at(drawn[80], 0.95) < 2 && at(drawn[200], 0.95) < 5, [at(drawn[80], 0.95), at(drawn[200], 0.95)]);
  C.check('A known answer: the park\'s way is wrong far more often (' + (100 * share(park, 80, 120)).toFixed(0) + '% at 80 ms with 120 ms or more in it)', share(park, 80, 120) > 0.2);
}

if (/[BC]/.test(ONLY)) {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const dev = await startDev(8862, { ROOMS_OPEN: 'true' }, { fresh: true }), browser = await openBrowser(), proxies = [];
  /* a race of the two pages from the host's button to both on the road, with a driver in each */
  async function friends(origin) {
    const A = await openPage(browser, origin, { q: 'live=on' });
    await A.until(() => window.__loop.versus.V.open === true, 30000);
    await A.tap('[data-action="vs"]'); await A.tap('[data-action="vs-friend"]');
    await A.until(() => { const R = window.__loop.versus.V.race; return R && R.S.state === 'in'; }, 20000);
    const B = await openPage(browser, origin, { q: 'live=on&vs=' + (await A.state()).race.code, save: null });
    await B.tap('[data-action="vs-accept"]');
    return [A, B];
  }
  async function go(A, B, kinds) {
    for (const P of [A, B]) await P.until(() => { const V = window.__loop.versus.V; return V.run && V.run.kind === 'live' && !V.run.verdict && window.__loop.app.state === 'countdown'; }, 40000);
    const t = SET[(await A.state()).race.track].index, k = kinds || ['slide', 'slide'];
    await A.drive(k[0], N[t][k[0]]); await B.drive(k[1], N[t][k[1]]);
    /* what this phone's eyes were told at the line: the place, and whether the other's drawn car was over it */
    for (const P of [A, B]) await P.ev(() => { const V = window.__loop.versus.V, R = V.run; window.__saw = null; window.__starts = window.__starts || []; const id = setInterval(() => { if (V.run !== R) { clearInterval(id); return; } if (R.home !== null && !window.__saw) { window.__saw = { place: R.place, foe: R.foe.ahead.state.d, metres: R.T.metres, age: R.foe.ahead.state.age }; clearInterval(id); } }, 4); });
  }
  const done = (P, ms) => P.until(() => { const L = window.__loop; return L.app.state === 'results' && !L.results().wait && !L.results().driving && L.results(); }, ms || 120000).then(() => P.ev(() => { const r = window.__loop.results(); return { won: r.won, tie: r.tie, off: r.off, why: r.why, mine: r.mine, theirs: r.theirs, margin: r.margin, photo: r.photo, name: r.name, gone: r.gone, meLeft: r.meLeft, bonus: r.bonus, coins: r.coins, saw: window.__saw, lost: window.__loop.versus.V.run.lost, words: document.querySelector('.results .hero').innerText.replace(/\s+/g, ' ') }; }));
  const agree = (a, b) => a.won === !b.won && a.mine === b.theirs && a.theirs === b.mine && !a.off;
  const line = (a, b) => (a.won ? 'host ' : 'guest ') + 'by ' + (a.margin === null ? '-' : Math.round(a.margin) + ' ms') + ' (' + a.mine + ' / ' + b.mine + ')';
  const again = async (A, B) => { await A.tap('.nxt'); await A.until(() => window.__loop.results().asked || window.__loop.app.state === 'versus', 8000); await B.tap('.nxt'); };
  try {
    out.pages = [];
    if (ONLY.includes('B')) for (const [each, port] of [[0, 0], [80, 8863], [200, 8864]]) {
      if (EACH !== null && EACH !== each) continue;
      let origin = dev.origin; if (each) { const p = await startProxy(port, 8862, { rtt: each * 2, jitter: 0.5 }); proxies.push(p); origin = p.origin; }
      console.log('\nB  two pages, ' + each + ' ms each way');
      const [A, B] = await friends(origin);
      for (let n = 0; n < 2; n++) {
        await go(A, B); const [a, b] = await Promise.all([done(A), done(B)]);
        const starts = await Promise.all([A, B].map(P => P.ev(() => { const S = window.__loop.versus.V.race.S; return { off: S.clock.off - performance.timeOrigin, rtt: S.clock.rtt }; })));
        out.pages.push({ each, a, b, clocks: Math.abs(starts[0].off - starts[1].off) });
        C.check('B ' + each + ' ms: the same winner, the same times on both: ' + line(a, b) + ', the two clocks ' + Math.abs(starts[0].off - starts[1].off).toFixed(1) + ' ms apart', agree(a, b), { a: a.words, b: b.words });
        for (const [who, r] of [['host', a], ['guest', b]]) if (r.saw && r.margin !== null) console.log('     ' + who + ' at the line: ' + (r.saw.foe >= r.saw.metres ? 'the other already over it' : 'the other ' + (r.saw.metres - r.saw.foe).toFixed(1) + ' m short of it') + ', place ' + r.saw.place + ', result ' + (r.won ? 'won' : 'lost'));
        C.check('B ' + each + ' ms: under ' + VS.PHOTO_MS + ' ms, and only then, both call it a photo finish', [a, b].every(r => !!r.photo === (r.margin !== null && r.margin < VS.PHOTO_MS)), [a.photo, b.photo, a.margin]);
        C.check('B ' + each + ' ms: what was seen agrees with what was said, or it was a photo finish', [a, b].every(r => !r.saw || r.photo || (r.saw.foe >= r.saw.metres) === !r.won));
        if (SHOTS && !each && !n) { await A.shot(SHOTS + '/results-won.png'); await B.shot(SHOTS + '/results-lost.png'); }
        if (n === 0) await again(A, B);
      }
      C.check('B ' + each + ' ms: no fault in either page', !A.errors.length && !B.errors.length, [...A.errors, ...B.errors].slice(0, 3));
      await A.ctx.close(); await B.ctx.close();
    }
    if (ONLY.includes('C')) {
      console.log('\nC  phones that are not well');
      const [A, B] = await friends(dev.origin), dist = (P, m) => P.until(m => { const R = window.__loop.versus.V.run; return R && R.dist > m; }, 60000, m);
      /* stalled: nothing at all runs in the guest's page for 3 s, twice */
      await go(A, B); await dist(B, 200); await B.ev(() => { const t = performance.now(); while (performance.now() - t < 3000); }); await dist(B, 700); await B.ev(() => { const t = performance.now(); while (performance.now() - t < 3000); });
      { const [a, b] = await Promise.all([done(A), done(B)]); C.check('C a page that stalls 3 s twice loses that time (' + b.lost.toFixed(1) + ' s) and no more: ' + line(a, b), agree(a, b) && a.won && b.lost > 5 && b.lost < 7 && b.why === 'line'); out.stalled = { a, b }; }
      /* slow at drawing: 170 ms a frame, six a second */
      await again(A, B); await go(A, B, ['grip', 'slide']); await B.ev(() => { window.__slow = true; const f = () => { if (!window.__slow) return; const t = performance.now(); while (performance.now() - t < 170); requestAnimationFrame(f); }; requestAnimationFrame(f); });
      { const [a, b] = await Promise.all([done(A), done(B)]); await B.ev(() => { window.__slow = false; }); C.check('C six frames a second costs a phone nothing on the clock (' + b.lost.toFixed(2) + ' s lost) and it can win: ' + line(a, b), agree(a, b) && b.lost < 1 && b.won); out.slow = { a, b }; }
      /* hidden for 5 s: ridden out */
      const hide = (P, on) => P.ev(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (on ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); if (on) { window.__feel.__raf = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.__held = f; return 0; }; } else { window.requestAnimationFrame = window.__feel.__raf; if (window.__held) { const f = window.__held; window.__held = null; window.requestAnimationFrame(f); } } }, on);
      await again(A, B); await go(A, B); await dist(B, 300); await hide(B, true); await sleep(1500);
      const told = await A.text('#vrSay'); await sleep(3500); await hide(B, false); await sleep(700); const backAgain = await A.text('#vrSay');
      { const [a, b] = await Promise.all([done(A), done(B)]); C.check('C a page put away for 5 s keeps its seat: the other is told "' + told + '", then "' + backAgain + '"; ' + line(a, b), agree(a, b) && /signal|gone|stepped/.test(told || '') && /back/.test(backAgain || '') && b.why === 'line'); out.hidden = { a, b, told, backAgain }; }
      /* hidden for good: it has lost, and the other drives on and wins */
      await again(A, B); await go(A, B); await dist(B, 300); await hide(B, true); await sleep(11500); const drive = await A.text('#vrSay'), still = (await A.state()).app;
      { const a = await done(A); C.check('C a page put away for longer has lost: "' + drive + '" while the other drives on (' + still + '), and it wins at the line: "' + a.words + '"', a.won === true && a.why === 'left' && /gone/.test(drive || '') && still === 'drive' && a.bonus === 0); out.gone = { a, drive };
        await hide(B, false); await sleep(1500); const b = await B.ev(() => ({ state: window.__loop.app.state, out: window.__loop.versus.V.run && window.__loop.versus.V.run.out, verdict: window.__loop.versus.V.run && window.__loop.versus.V.run.verdict, msg: document.querySelector('#vscall') && document.querySelector('#vscall').innerText })); const shown = await B.until(() => { const e = document.querySelector('.results .hero'); return e && e.innerText.replace(/\s+/g, ' '); }, 8000).catch(() => null); C.check('C and it is told so when it comes back: "' + shown + '"', b.verdict && b.verdict.won === false && /WINS/.test(shown || '') && /gone too long/.test(shown || ''), b.out);
        if (SHOTS) await A.shot(SHOTS + '/results-walkover.png'); }
      C.check('C no fault in either page', !A.errors.length && !B.errors.length, [...A.errors, ...B.errors].slice(0, 3));
      await A.ctx.close(); await B.ctx.close();
      /* closed */
      const [D, E] = await friends(dev.origin); await go(D, E); await dist(E, 200); await E.page.close(); const c = await done(D);
      C.check('C a page closed mid race: the other wins at the line, with no bonus: "' + c.words + '"', c.won === true && c.why === 'left' && c.bonus === 0 && c.mine > 20000); out.closed = c;
      C.check('C and no fault', !D.errors.length, D.errors.slice(0, 3));
      await D.ctx.close();
    }
  } catch (e) { C.check('the probe ran to its end', false, String(e && e.stack || e)); }
  finally { await browser.close(); for (const p of proxies) await p.close(); await dev.stop(); }
}
process.exit(C.done(out) ? 0 : 1);
