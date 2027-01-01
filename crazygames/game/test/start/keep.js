/* NOBODY'S PROGRESS IS LOST TO AN UPDATE (1 January 2027, the author's
   word: "don't reset any player's progress from now on"). saves.json
   holds what builds that were live left on a player's device. This build
   opens each, on a desktop and on a phone, and:
   1. everything in it is there: coins, cars and what they wear, stars,
      bests, missions, rivals, the park, the Lab, the daily, the races;
   2. every ghost in it is raced again, and ends to the last digit where
      it ended when it was driven, on whatever this build has done to the
      driving since;
   3. tools/keep.js, which the site's build runs, finds nothing taken.
   Known answers: an old ghost driven by today's rule for a held slide
   ends somewhere else; a wipe, a new save key, a leaderboard started
   again, a car's new revision, a track replaced, a car gone and a store
   deleted are each named.

   node game/test/start/keep.js
   node game/test/start/keep.js --make "1 January 2027"   adds a save made
      here: five runs by a careless player who keeps BRAKE down and steers
      out of his slides, and something of everything else a save can
      hold. Run it in the tree that is live, before a change to the
      driving or to the save goes out, so that the change is held to it */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { start, openPage } from '../feel/lib.js';
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&keys=2&turn=2&live=off&lang=en', FILE = fileURLToPath(new URL('./saves.json', import.meta.url));
const made = process.argv.includes('--make') ? process.argv[process.argv.indexOf('--make') + 1] : null, list = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : [];
let bad = 0; const say = (ok, s) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + s); };
const env = await start();
async function open(phone, keys) {
  const pg = await openPage(env, phone ? { width: 844, height: 390 } : { width: 1280, height: 720 }, Q, { touch: phone, init: `for (const [k, v] of Object.entries(${JSON.stringify(keys)})) localStorage.setItem(k, v);` });
  await pg.page.waitForFunction(() => window.__loop && ['free', 'title'].includes(window.__loop.app.state), null, { timeout: 180000 });
  await pg.page.evaluate(() => { window.__feel.draw = false; window.__clock = 1000; window.__tick = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; window.__feel.frame(window.__clock); } }; }); return pg;
}
const stored = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('driftfever.cg.')).sort().map(k => [k, localStorage.getItem(k)])));

if (made) {
  /* one run: toward the road ahead, BRAKE and the steering into every real corner, and BRAKE still down for 0.7 s after he steers out of it */
  const race = (p, car, track, phone) => p.evaluate(([car, track, phone]) => {
    const L = window.__loop, F = window.__feel, DEG = Math.PI / 180, K = { KeyW: 'w', KeyA: 'a', KeyD: 'd', Space: ' ' }, down = new Set(); L.save.state.car = car; L.startRun(L.careerSpec(track)); for (let i = 0; i < 900 && L.app.state !== 'drive'; i++) window.__tick(1);
    const W = F.world, C = L.app.ground.centre, len = L.app.ground.length, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dir = m => { const at = k => C[((Math.floor(m / len * C.length) + k) % C.length + C.length) % C.length], a = at(0), b = at(3); return Math.atan2(-(b.x - a.x), -(b.z - a.z)); };
    const key = (c, on) => { if (on === down.has(c)) return; on ? down.add(c) : down.delete(c); if (!phone) window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: K[c], bubbles: true })); else if (c === 'Space') F.input.touch.press('hb', on); else if (c === 'KeyW') F.input.touch.press('go', on); };
    let t = 0, side = 0; for (let i = 0; i < 60 * 170 && L.app.state === 'drive'; i++) { const c = W.car, e = wrap(dir(W.along + 14) - c.yaw) / DEG, bend = wrap(dir(W.along + 20) - dir(W.along)) / DEG; if (!t && Math.abs(bend) > 12) { t = 1; side = bend < 0 ? 1 : -1; } if (t && ++t > 130) t = 0;
      const held = t > 0 && t < 95, s = held ? (t < 53 ? side : -side) : e > 4 ? -1 : e < -4 ? 1 : 0; key('KeyW', true); key('Space', held); if (phone) F.input.touch.slide(s * 0.9); else { key('KeyA', s < 0); key('KeyD', s > 0); } window.__tick(1); }
    for (const c of [...down]) key(c, false); if (phone) F.input.touch.slide(null); window.__tick(90); const r = L.app.results; L.action('title'); return [car, track, r ? r.score : L.app.state, r && r.stars];
  }, [car, track, phone]);
  let pg = await open(false, {}), build = ''; try { build = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: fileURLToPath(new URL('.', import.meta.url)) }).toString().trim(); } catch (e) { /* not a checkout */ }
  const ids = await pg.page.evaluate(async () => { const S = window.__loop.save, C = await import('/src/garage/cosmetics.js'), M = await import('/src/garage/roster.js'), R = await import('/src/rivals/roster.js'), T = await import('/src/tune.js'), worn = k => C.ITEMS[k].map(i => i.id).filter(i => i !== C.STANDARD[k]);
    S.addCoins(200000); S.setOnboarded(); S.setParkSeen(); S.setCourse(3); M.ROSTER.slice(1).forEach((c, i) => { S.buyCar(c.id, c.price); S.setPaint(c.id, M.PAINTS[(i + 3) % M.PAINTS.length].id); M.UPGRADE_STATS.forEach((u, k) => { for (let n = 0; n < (i + k) % 4; n++) S.buyUpgrade(c.id, u); }); for (const k of C.KINDS) { S.buyCosmetic(c.id, k, worn(k)[i % worn(k).length]); S.buyCosmetic(c.id, k, worn(k)[(i + 1) % worn(k).length]); } });
    for (let i = 4; i < 22; i++) S.careerResult(i, 1 + i % 3, 5000 + 137 * i); for (let i = 0; i < 9; i++) S.missionResult('career:' + i, [i % 2, 1, i % 3 === 0]); S.missionResult('daily:2026-12-31', [1, 0, 1]); S.dailyResult('2026-12-31', 2, 7654); S.labResult('0123456789AB', 2, 4321); S.setLabLast('0123456789AB');
    R.RIVALS.forEach((r, i) => S.rivalResult(r.id, i < 4, i < 4 ? 900 + i : -250)); Object.keys(T.LOOP.PARK.COINS).forEach((k, i) => S.parkWin(k, i % 4)); if (S.versusResult) { S.versusResult(0, 61234, 1); S.versusResult(2, 70123, 0); S.versusResult(4, 65432, null); } return Object.keys(S.state); });
  console.log('holds ' + ids.join(', ')); const runs = [await race(pg.page, 'starter', 0, false), await race(pg.page, 'starter', 1, false), await race(pg.page, 'hatch', 2, false)]; let keys = await stored(pg.page); await pg.close();
  pg = await open(true, keys); runs.push(await race(pg.page, 'starter', 0, true), await race(pg.page, 'driftbuild', 3, true)); keys = await stored(pg.page); await pg.close(); await env.close(); delete keys['driftfever.cg.nudge'];
  list.push({ made, build, keys }); fs.writeFileSync(FILE, JSON.stringify(list, null, 1) + '\n'); console.log('made by ' + (build || 'a build with no name') + ': ' + JSON.stringify(runs) + ', ghosts ' + Object.keys(JSON.parse(keys['driftfever.cg.save.v1']).ghosts).join(' ') + ', ' + JSON.stringify(keys).length + ' characters'); process.exit(0);
}

const K = await import('../../../tools/keep.js');
for (const s of list) {
  const tag = s.build + ', ' + s.made, was = JSON.parse(s.keys['driftfever.cg.save.v1']); let caught = 0, slid = 0, ran = 0;
  for (const phone of [false, true]) {
    const pg = await open(phone, s.keys), p = pg.page, is = await p.evaluate(() => JSON.parse(JSON.stringify(window.__loop.save.state))), lost = K.loses({ ...s.keys, 'driftfever.cg.save.v1': JSON.stringify(is) });
    const gone = Object.keys(was).filter(k => JSON.stringify(was[k]) !== JSON.stringify(is[k]) && k !== 'ghosts'); say(!gone.length && !lost.length && Object.keys(was.ghosts).every(k => is.ghosts[k]), tag + ', ' + (phone ? 'a phone' : 'a desktop') + ': ' + is.coins + ' coins, ' + Object.keys(is.cars).length + ' cars, ' + Object.values(is.career).reduce((n, e) => n + e.stars, 0) + ' stars, ' + Object.keys(is.ghosts).length + ' ghosts, all as they were' + (gone.length ? '. NOT: ' + gone.join(', ') : ''));
    for (const [k, g] of Object.entries(was.ghosts).filter(([k]) => /^pads:/.test(k) === phone)) {
      const run = letgo => p.evaluate(([k, car, letgo]) => { const L = window.__loop, S = L.save.state, i = +/career:(\d+)/.exec(k)[1]; const had = S.ghosts[k]; if (letgo) S.ghosts[k] = { ...had, letgo: 1 }; S.car = car; L.startRun(L.careerSpec(i)); const has = !!L.app.ghost; for (let n = 0; n < 60 * 200 && L.app.ghost && !L.app.ghost.state.done; n++) window.__tick(1); const out = { has, done: has && L.app.ghost.state.done, h: L.ghostHash() }; L.action('title'); S.ghosts[k] = had; return out; }, [k, g.car, letgo]);
      const r = await run(false); ran++; say(r.has && r.done && r.h === g.hash, tag + ', ' + k + ' (' + g.car + ', ' + g.seconds.toFixed(0) + ' s, ' + g.score + '): raced, and ends to the last digit where it ended'); if (!g.letgo) { slid++; if ((await run(true)).h !== g.hash) caught++; }
    }
    if (pg.errors.length) say(false, tag + ' page errors ' + pg.errors[0]); await pg.close();
  }
  say(ran === Object.keys(was.ghosts).length && ran >= 4, tag + ': every ghost raced, ' + ran); if (slid) say(caught > 0, 'known answer: by today\'s rule for a held slide ' + caught + ' of ' + slid + ' end somewhere else: ' + (caught ? 'CAUGHT' : 'MISSED'));
}
await env.close();
{ const n = K.now(), found = K.problems(); say(!found.length, 'tools/keep.js: nobody loses anything to this update' + (found.length ? '. ' + found.join(' ') : ''));
  const tries = { 'a wipe': { wipe: n.wipe.replace('2026-12-19b', '2027-01-01a') }, 'a new save key': { save: 'driftfever.cg.save.v2' }, 'the leaderboards started again': { boards: 2 }, 'the recorded races put aside': { races: 2 }, 'a car\'s new revision': { handling: n.handling.replace('starter 1005', 'starter 1006') }, 'a track replaced': { tracks: n.tracks.map((t, i) => (i === 4 ? t.replace('1505', '1506') : t)) }, 'a car gone': { has: { ...n.has, car: n.has.car.slice(0, 4) } }, 'a store deleted': { stores: n.stores + ', and a class taken away' } };
  for (const [name, o] of Object.entries(tries)) { const f = K.problems({ ...n, ...o }); say(f.length === 1, 'known answer: ' + name + ' is named: ' + (f.length === 1 ? 'CAUGHT' : 'MISSED ' + f.length)); }
  const more = K.problems({ ...n, tracks: [...n.tracks, 'sprint 9999 1400 1 1 -'], has: { ...n.has, car: [...n.has.car, 'van'] }, stores: n.stores + ', v5 More' }); say(!more.length, 'and a 25th track, a sixth car and a new store are no loss to anybody'); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
