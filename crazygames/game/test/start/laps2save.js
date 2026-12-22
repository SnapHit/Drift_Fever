/* AN EXISTING PLAYER'S SAVE, ROUND 2 (22 December 2026): Rookie's four
   circuits run two laps, not three, and progress is never wiped. In Node,
   a save written by the live build before (BEFORE below) with stars on
   every Rookie track, coins, cars, missions, park medals and ghosts:
   1. stars, coins, cars, missions, medals and every other best and ghost
      are as they were;
   2. on the four shortened tracks alone the best is 0 and the ghost gone
      from the save, both kept whole under driftfever.cg.laps3;
   3. it happens once: a best made over two laps survives the next load;
   4. a full storage: nothing moves, nothing is lost;
   5. the opening steps carry over (park.guide 0 to 4 to park.course), and
      a finished player is not sent back to them;
   6. a new save has nothing set aside.
   node game/test/start/laps2save.js */
import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { execFileSync } from 'node:child_process'; import { pathToFileURL, fileURLToPath } from 'node:url';
globalThis.location = { search: '', hostname: 'localhost', href: 'http://localhost/' };
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..'), BEFORE = '4255917';
let fails = 0; const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
const N = await import('../../src/loop/save.js'), { FIRST_ON } = await import('../../src/first.js'), { SHORTENED } = await import('../../src/loop/modes.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'laps2-'));
execFileSync('sh', ['-c', `git -C "${repo}" archive ${BEFORE} crazygames/game/src | tar -x -C "${tmp}"`]); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const O = await import(pathToFileURL(path.join(tmp, 'crazygames/game/src/loop/save.js')).href);
const mem = (init, full) => { const m = new Map(init || []); return { m, getItem: k => m.has(k) ? m.get(k) : null, setItem(k, v) { if (full && full(k)) throw new Error('QuotaExceededError'); m.set(k, String(v)); }, removeItem: k => m.delete(k) }; };
const ghost = s => ({ score: s, best: s, car: 'starter', paint: 'cyan', steps: 60, hash: 'x', tape: [[60, 0, 1, 0, 0]], when: 5, seconds: 60, gen: 1, rev: 5 });
const st = mem(), old = O.createSave({ storage: st }); old.load && old.load();
Object.assign(old.state, { coins: 4321, onboarded: true }); for (let i = 0; i < 8; i++) old.state.career[i] = { stars: 1 + i % 3, best: 1000 + i };
old.state.missions['career:0'] = [1, 0, 1]; old.state.park.won.donut = 2; old.state.park.guide = 4;
for (const k of ['pads:first:career:0', 'first:career:1', 'first:career:2', 'pro:career:4', 'career:5', 'daily:2026-12-22']) old.state.ghosts[k] = ghost(900);
st.setItem(O.KEY, JSON.stringify(old.state)); const text = st.getItem(O.KEY), was = O.repair(JSON.parse(text)).state;
say(FIRST_ON && SHORTENED.join() === '0,2,4,6', 'the build as it ships, shortened tracks ' + SHORTENED.map(i => i + 1).join(', '));
const s = N.createSave({ storage: st }); s.load && s.load(); const S = s.state, aside = JSON.parse(st.getItem(N.LAPS3_KEY) || 'null');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
say(S.coins === was.coins && same(S.cars, was.cars) && S.car === was.car && same(S.missions, was.missions) && same(S.park.won, was.park.won) && Object.keys(was.career).every(k => S.career[k].stars === was.career[k].stars), '1. coins ' + S.coins + ', cars, missions, medals and all ' + Object.keys(S.career).length + ' tracks\' stars as they were');
say([1, 3, 5, 7].every(i => S.career[i].best === 1000 + i) && S.ghosts['first:career:1'] && S.ghosts['career:5'] && S.ghosts['daily:2026-12-22'], '   every other best and ghost as it was');
say(SHORTENED.every(i => S.career[i].best === 0) && !S.ghosts['pads:first:career:0'] && !S.ghosts['first:career:2'] && !S.ghosts['pro:career:4'], '2. the four: no best, no ghost');
say(aside && SHORTENED.every(i => aside.best[i] === 1000 + i) && Object.keys(aside.ghosts).length === 3 && Object.keys(aside.ghosts).every(k => same(aside.ghosts[k], was.ghosts[k])), '   set aside whole: ' + (aside ? Object.values(aside.best).join(', ') + '; ' + Object.keys(aside.ghosts).join(', ') : 'nothing'));
S.career[0].best = 640; st.setItem(N.KEY, JSON.stringify(S)); const again = N.createSave({ storage: st }); again.load && again.load();
say(again.state.career[0].best === 640 && JSON.parse(st.getItem(N.LAPS3_KEY)).best[0] === 1000, '3. once: a two lap best of 640 stays on the next visit');
const fu = mem([[N.KEY, text]], k => k === N.LAPS3_KEY), f = N.createSave({ storage: fu }); f.load && f.load();
say(f.state.career[0].best === 1000 && !!f.state.ghosts['pads:first:career:0'] && f.state.laps2 !== true, '4. a full storage: best and ghost still in the save');
say([0, 1, 2, 3, 4].map(g => N.repair({ park: { won: {}, guide: g } }).state.park.course || 0).join() === '0,0,1,2,3' && S.park.course === 3, '5. steps carried over: ' + [0, 1, 2, 3, 4].map(g => N.repair({ park: { won: {}, guide: g } }).state.park.course || 0).join(', '));
const nw = mem(), n = N.createSave({ storage: nw }); n.load && n.load(); say(!nw.m.has(N.LAPS3_KEY) && n.state.laps2 === true, '6. a new save has nothing set aside');
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
