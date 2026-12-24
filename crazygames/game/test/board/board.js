/* THE LEADERBOARDS (23 December 2026; src/board/, worker/boards.js).
   A  the rules, in Node: boards, days, the scoring's numbers, a path packed
      and read back, and a path's ghost driving where the car went
   B  the game against the real Worker under wrangler dev: a run posts, a
      second player finds and races it, beats it, and passes it; the line
      in the run, the results, the link, a new player opening it, a locked
      track, a closed day, the opt out
   C  what the Worker refuses: made up scores, speeds, totals, another
      site's page, a flood of names; the author's page and a removal
   Known answers: without __boardTest this page asks and posts nothing;
   the honest path with its score times five is refused.

   node game/test/board/board.js [--shots dir]     (from crazygames/) */
import { startDev, checker, sleep } from '../live/lib.js';
import { chromium } from 'playwright';
import fs from 'node:fs'; import path from 'node:path';
import { BOARD, SCORE_RULE, checkRun, parseBoard, packSample, fromBase64, toBase64, readSample } from '../../src/board/rules.js';
import { createPathRecorder, createPathGhost } from '../../src/board/ghost.js';
import { TUNE } from '../../src/tune.js';

const C = checker('board'), args = process.argv.slice(2), OUT = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const NOW = Date.parse('2026-12-23T02:00:00Z');
console.log('\nA  the rules');
C.check('A boards read', parseBoard('c:0').index === 0 && parseBoard('c:23').index === 23 && parseBoard('d:2026-12-23').date === '2026-12-23');
C.check('A not boards', ['c:24', 'c:01', 'd:2026-02-30', 'd:26-1-1', '', null, 'x', 'c:-1', "d:2026-12-23' OR 1"].every(x => parseBoard(x) === null));
C.check('A today anywhere on earth, and no other day', !!parseBoard('d:2026-12-23', NOW) && !!parseBoard('d:2026-12-22', NOW) && !parseBoard('d:2026-12-21', NOW) && !parseBoard('d:2026-12-24', NOW) && !!parseBoard('d:2026-12-24', Date.parse('2026-12-23T10:30:00Z')));
C.check('A the scoring numbers are the game\'s', Object.keys(SCORE_RULE).every(k => TUNE.SCORING[k] === SCORE_RULE[k]));
{
  const rec = createPathRecorder(), car = s => ({ x: 60 * Math.sin(s / 240), z: -60 * Math.cos(s / 240) - 900, y: s / 900, yaw: -s / 240 + 9 }), g0 = car(0); rec.reset(g0);
  const N = 2400; for (let s = 1; s <= N; s++) rec.step(car(s), s);
  const g = createPathGhost({ path: rec.bytes(), score: 2500 }); let worst = 0, turn = 0; const o = {}, tot = [];
  g.reset(); for (let s = 1; s <= N; s++) { g.step(); g.pose(1, o); const c = car(s); worst = Math.max(worst, Math.hypot(o.x - c.x, o.z - c.z)); turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(o.yaw - c.yaw), Math.cos(o.yaw - c.yaw)))); if (s === 1200) tot.push(g.total()); }
  C.check('A a path\'s ghost is where the car was (worst ' + (worst * 100).toFixed(1) + ' cm, ' + (turn * 57.3).toFixed(2) + ' deg)', worst < 0.12 && turn < 0.01 && g.state.done && Math.abs(tot[0] - 1200) <= BOARD.PTS && g.total() === 2500);
  C.check('A base64 there and back', Buffer.compare(Buffer.from(fromBase64(toBase64(rec.bytes()))), Buffer.from(rec.bytes())) === 0);
}

const b = process.env.PLAYWRIGHT_BROWSERS_PATH; const exe = b && fs.readdirSync(b).map(x => b + '/' + x + '/chrome-linux/chrome').find(p => /chromium-/.test(p) && fs.existsSync(p));
const d = await startDev(8851, { BOARD_KEY: 'only-for-this-probe' }, { fresh: true });
const browser = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const post = (body, origin) => fetch(d.origin + BOARD.PATH, { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: origin === null ? {} : { Origin: origin || d.origin } }).then(async r => ({ status: r.status, ...(await r.json().catch(() => ({}))) }));
const get = (bd, who) => fetch(d.origin + BOARD.PATH + '?b=' + bd, { headers: who ? { 'x-player': who } : {} }).then(r => r.json());
try {
  console.log('\nB  the game');
  const open = async (q, test, seed) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 785 }, hasTouch: true, isMobile: true, timezoneId: 'Australia/Sydney' });
    if (test !== false) await ctx.addInitScript(() => { window.__boardTest = true; });
    if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('driftfever.cg.seeded')) { localStorage.setItem('driftfever.cg.seeded', '1'); localStorage.setItem(s[0], s[1]); } }, seed);
    const p = await ctx.newPage(), sent = [], errors = []; p.on('pageerror', e => errors.push(String(e)));
    p.on('request', r => { if (/\/live\/(board|ghost)/.test(r.url())) sent.push(r.method()); });
    await p.goto(d.origin + '/?renderer=webgl2' + (q || ''), { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => window.__loop && window.__ready, null, { timeout: 180000, polling: 250 });
    await p.evaluate(() => { const F = window.__feel; F.draw = false; window.__drive = (spec, player, most) => { const L = window.__loop; if (spec) L.startRun(spec); let now = performance.now(); const f = () => { now += 1000 / 60; F.frame(now); }; for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) f(); F.setDriver({ player }); const seen = []; let i = 0, off = 0; const P = {}; for (; i < (most || 14000) && L.app.state === 'drive'; i++) { f(); if (i % 30 === 0) seen.push(document.querySelector('#toBeat') ? document.querySelector('#toBeat').textContent : ''); } F.setDriver(null); return { frames: i, state: L.app.state, score: L.app.results && Math.round(L.app.results.score), seconds: L.app.results && L.app.results.seconds, seen: [...new Set(seen)].slice(0, 400) }; }; });
    return { ctx, p, sent, errors };
  };
  const shot = async (p, n) => { if (!OUT) return; await p.evaluate(() => { const F = window.__feel; F.draw = true; F.frame(performance.now()); F.frame(performance.now() + 17); }); await p.waitForTimeout(700); await p.screenshot({ path: path.join(OUT, n + '.png'), timeout: 120000 }); await p.evaluate(() => { window.__feel.draw = false; }); };
  const line = p => p.waitForFunction(() => { const e = document.querySelector('.results .bdline'); return e && !/Posting/.test(e.textContent) ? e.innerText.replace(/\s+/g, ' ') : null; }, null, { timeout: 20000, polling: 200 }).then(h => h.jsonValue());

  const A = await open();
  const r1 = await A.p.evaluate(() => __drive(__loop.careerSpec(0), 'grip')), l1 = await line(A.p), path1 = await A.p.evaluate(() => Array.from(__loop.app.path.bytes()));
  C.check('B a finished run posts: ' + r1.score + ' in ' + r1.seconds.toFixed(1) + ' s: "' + l1 + '"', r1.state === 'results' && /#1 of 1/.test(l1));
  const b1 = await get('c:0'), me1 = b1.top[0];
  C.check('B the board holds it, with a made up name', b1.total === 1 && me1.score === r1.score && /^[A-Z][a-z]+ [A-Z][a-z]+ \d\d$/.test(me1.name) && !JSON.stringify(b1).includes('pid'), me1);
  await shot(A.p, 'results-first');

  const B = await open('', true);
  await B.p.evaluate(() => { __loop.save.state.career['0'] = { best: 1, stars: 1 }; __loop.action('board', 'c:0'); });
  await B.p.waitForSelector('.board .bdr', { timeout: 20000 });
  C.check('B another player sees it, and is not on it', (await B.p.locator('.board .bdr').count()) === 1 && !(await B.p.locator('.board .bdr.me').count()));
  await shot(B.p, 'board-career');
  await B.p.locator('.board .bdr').first().click();
  await B.p.waitForFunction(() => window.__loop.app.duel, null, { timeout: 20000, polling: 100 });
  /* the ghost, frame by frame, against the path the first player's car took */
  const race = await B.p.evaluate(P => { const L = __loop, F = __feel, v = new DataView(new Uint8Array(P).buffer); let now = performance.now(), worst = 0; const o = {}; const start = document.querySelector('#toBeat').textContent; for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) F.frame(now += 1000 / 60); let k = 0; for (; k < 600; k++) { F.frame(now += 1000 / 60); const s = L.app.ghost.state.steps; if (s % 12 === 0) { L.app.ghost.pose(1, o); const q = s / 12 * 10; worst = Math.max(worst, Math.hypot(o.x - v.getInt16(q, true) / 20, o.z - v.getInt16(q + 2, true) / 20)); } } return { worst, start, name: L.app.duel.name, steps: L.app.ghost.state.steps }; }, path1);
  C.check('B it drives the same run (worst ' + (race.worst * 100).toFixed(1) + ' cm over ' + race.steps + ' steps)', race.worst < 0.05 && race.steps > 900);
  C.check('B before GO: "' + race.start + '"', race.start.includes(me1.name) && /to beat/.test(race.start));
  if (OUT) { await B.p.evaluate(() => { __feel.setDriver({ player: 'slide' }); let n = performance.now() + 1e6; for (let i = 0; i < 200; i++) __feel.frame(n += 1000 / 60); }); await shot(B.p, 'race'); }
  const r2 = await B.p.evaluate(() => __drive(null, 'slide')), l2 = await line(B.p), won = r2.score > r1.score;
  C.check('B in the run: ' + r2.seen.slice(0, 3).map(x => '"' + x + '"').join(' '), r2.seen.some(x => / (ahead of|behind) /.test(x)) && r2.seen.every(x => x.includes(me1.name)));
  C.check('B at the end (' + r2.score + '): "' + l2 + '"', l2.includes((won ? 'You beat ' : 'short of ') + (won ? me1.name : me1.name)) && /#[12] of 2/.test(l2));
  await shot(B.p, 'results-race');
  const again = await B.p.evaluate(() => { __loop.app.lockout = 0; __loop.action('again'); return !!__loop.app.duel; });
  C.check('B GO AGAIN races the same run until it is beaten', again === !won, { again, won });
  /* a worse run changes nothing */
  await B.p.evaluate(() => { __loop.startRun(__loop.careerSpec(0)); }); const r3 = await B.p.evaluate(() => { const L = __loop, F = __feel; let n = performance.now() + 2e6; for (let i = 0; i < 1200; i++) F.frame(n += 1000 / 60); L.finishNow(); return Math.round(L.app.results.score); });
  await line(B.p); const b2 = await get('c:0'); C.check('B a worse run (' + r3 + ') leaves the best one', b2.total === 2 && b2.top.some(x => x.score === r2.score));
  C.check('B no page errors', !A.errors.length && !B.errors.length, [...A.errors, ...B.errors].slice(0, 3));

  /* the day's track, and its link */
  await A.p.evaluate(() => __loop.action('daily')); const r4 = await A.p.evaluate(() => __drive(null, 'grip')), l4 = await line(A.p); C.check('B the daily posts to its day: "' + l4 + '"', /#1 of 1/.test(l4));
  const key = await A.p.evaluate(() => __loop.app.results.board.b), bd = await get(key);
  await A.p.evaluate(() => { window.__copied = ''; navigator.share = o => { window.__copied = o.text + ' ' + o.url; return Promise.resolve(); }; __loop.action('share'); });
  const words = await A.p.evaluate(() => window.__copied); C.check('B SHARE: "' + words + '"', words.includes(r4.score.toLocaleString('en-AU')) && words.endsWith('/?race=' + bd.top[0].id));
  const N = await open('&race=' + bd.top[0].id);
  await N.p.waitForSelector('.challenge', { timeout: 20000 });
  C.check('B a new player opens it: "' + (await N.p.locator('.challenge .side').innerText()).replace(/\s+/g, ' ').slice(0, 150) + '"', !(await N.p.evaluate(() => location.search)).includes('race='));
  await shot(N.p, 'challenge');
  await N.p.locator('.challenge .mi.primary').click(); await N.p.waitForTimeout(300);
  C.check('B one press and it is raced', await N.p.evaluate(() => __loop.app.duel && __loop.app.spec.mode === 'daily' && ['countdown', 'drive'].includes(__loop.app.state))); await N.ctx.close();
  /* a career run on a track a new player has not opened, and a run that is gone */
  await A.p.evaluate(() => { for (let i = 0; i < 4; i++) __loop.save.state.career[i] = { best: 1, stars: 2 }; }); await A.p.evaluate(() => __drive(__loop.careerSpec(4), 'grip')); await line(A.p); const b5 = await get('c:4');
  for (const [id, want, what] of [[b5.top[0].id, 'has not reached', 'a track not open yet'], ['0123456789abcd', 'no longer there', 'a run that is gone']]) { const X = await open('&race=' + id); await X.p.waitForSelector('.board .say', { timeout: 20000 }); const say = await X.p.locator('.board .say').innerText(); C.check('B a link to ' + what + ': "' + say + '"', say.includes(want)); await X.ctx.close(); }
  /* the opt out, and everywhere else */
  const O = await open(); await O.p.evaluate(() => { __loop.action('board'); }); await O.p.waitForTimeout(500); await O.p.evaluate(() => __loop.action('board-post')); await O.p.waitForTimeout(100); await shot(O.p, 'board-today'); O.sent.length = 0;
  await O.p.evaluate(() => { __loop.startRun(__loop.careerSpec(0)); }); await O.p.evaluate(() => { const F = __feel; let n = performance.now(); for (let i = 0; i < 1400; i++) F.frame(n += 1000 / 60); __loop.finishNow(); }); const lo = await line(O.p);
  C.check('B POST MY SCORES off: nothing leaves the device ("' + lo + '")', O.sent.length === 0 && /stay on this device/.test(lo)); await O.ctx.close();
  const K = await open('', false); await K.p.evaluate(() => { __loop.startRun(__loop.careerSpec(0)); const F = __feel; let n = performance.now(); for (let i = 0; i < 1400; i++) F.frame(n += 1000 / 60); __loop.finishNow(); }); await K.p.waitForTimeout(500);
  C.check('B known answer: without __boardTest nothing is asked or posted, and there is no tile', K.sent.length === 0 && !(await K.p.evaluate(() => { __loop.action('title'); return !!document.querySelector('.boardbtn') || !!document.querySelector('.bdline'); }))); await K.ctx.close();

  console.log('\nC  the Worker');
  const honest = { r: BOARD.REV, b: 'c:7', player: 'a'.repeat(24), score: r1.score, seconds: (path1.length / 10 - 1) / 10, stars: 1, car: 'starter', paint: 'cyan', look: {}, path: toBase64(new Uint8Array(path1)) };
  const ck = checkRun(honest); C.check('C an honest run is inside what its path could earn (' + r1.score + ' of ' + Math.round(ck.most) + ')', ck.ok);
  const flat = n => { const k = path1.length / 10; return forged(v => { for (let i = 0; i < k; i++) v.setUint16(i * 10 + 8, Math.floor(n * i / (k - 1) / 4), true); }); };   /* the honest path with another total along it */
  const forged = (f) => { const u = new Uint8Array(path1), v = new DataView(u.buffer); f(v, u.length / 10); return toBase64(u); };
  const line2 = forged((v, n) => { for (let i = 0; i < n; i++) packSample(v, i, 0, 0, -i * 3, 0, 9000 * i / (n - 1)); });
  for (const [what, o, err] of [['the honest path with its score times five', { score: r1.score * 5, path: flat(r1.score * 5) }, 'points'], ['a score that is not the path\'s own', { score: r1.score + 50 }, 'total'], ['a straight line with a big total', { path: line2, score: 9000 }, 'points'], ['a teleport every sample', { path: forged((v, n) => { for (let i = 0; i < n; i++) packSample(v, i, i % 2 * 400, 0, 0, 0, 0); }) }, 'speed'], ['a total that falls', { path: forged((v, n) => v.setUint16((n >> 1) * 10 + 8, 60000, true)) }, 'total'], ['a clock that lies', { seconds: 20 }, 'length'], ['an old day', { b: 'd:2026-01-01' }, 'board'], ['another revision', { r: 99 }, 'rev'], ['a bad player', { player: 'x' }, 'player'], ['markup for a car', { car: '<b>' }, 'look'], ['a car there is not', { car: 'zeppelin' }, 'look'], ['a paint there is not', { paint: 'plaid' }, 'look'], ['no path', { path: '' }, 'path']]) { const r = await post({ ...honest, ...o }); C.check('C refused: ' + what, r.status === 400 && r.error === err, r); }
  C.check('C refused: another site, nowhere, not JSON, too long', (await post(honest, 'https://example.com')).status === 403 && (await post(honest, null)).status === 403 && (await post('{')).status === 400 && (await post({ ...honest, pad: 'x'.repeat(BOARD.BODY_MAX) })).status === 403 && (await get('c:7')).total === 0);
  /* a full board */
  const many = async (n, base) => { for (let i = 0; i < n; i += 20) await Promise.all(Array.from({ length: Math.min(20, n - i) }, (_, k) => post({ ...honest, player: (base + (i + k).toString(36).padStart(4, '0')).padEnd(24, 'z'), score: 100 + i + k, path: flat(100 + i + k) }))); };
  await many(BOARD.KEEP + 5, 'q'); const full = await get('c:7'); C.check('C a board keeps its best ' + BOARD.KEEP, full.total === BOARD.KEEP && full.top[0].score === 100 + BOARD.KEEP + 4 && full.top.length === BOARD.TOP);
  const low = await post({ ...honest, player: 'b'.repeat(24), score: 50, path: flat(50) }); C.check('C a run under them all is told so', low.ok && low.full && !low.me);
  const mid = await post({ ...honest, player: 'c'.repeat(24), score: 250, path: flat(250) }), up = await get('c:7', 'c'.repeat(24)); C.check('C rank and the run just above', mid.me.rank === up.me.rank && up.above.score >= 250 && up.above.score <= 251 && up.me.score === 250, { rank: up.me.rank, above: up.above.score });
  /* the author's page */
  const adm = k => fetch(d.origin + '/live/boards?key=' + k), pg = await (await adm('only-for-this-probe')).text();
  C.check('C the author\'s page wants its key', (await adm('nope')).status === 404 && /Remove/.test(pg) && pg.includes(me1.name));
  const rm = await fetch(d.origin + '/live/boards', { method: 'POST', body: new URLSearchParams({ key: 'only-for-this-probe', id: up.me.id }) }), after = await get('c:7', 'c'.repeat(24));
  await post({ ...honest, player: 'c'.repeat(24), score: 260, path: flat(260) }); C.check('C a player removed is off every board and stays off', rm.status === 200 && !after.me && !(await get('c:7', 'c'.repeat(24))).me && (await fetch(d.origin + BOARD.GHOST + '?id=' + up.me.id)).status === 404);
  await A.ctx.close(); await B.ctx.close();
} catch (e) { C.check('no throw: ' + (e.stack || e).toString().slice(0, 400), false); } finally { await browser.close(); await d.stop(); }
const s = await startDev(8852, {}); try { C.check('C with no BOARD_KEY the author\'s page is a 404', (await fetch(s.origin + '/live/boards?key=')).status === 404); } finally { await s.stop(); }
process.exit(C.done() ? 0 : 1);
