/* PARK 2 MEASURE 2, THE SAVES (briefs/PARK-2.md). In Node, with main's
   own save code beside this build's (main's game/src from git,
   MAIN_REF names another ref than origin/main), as the playground's
   park/saves.js does it.

   1. A save from main with park levels won (every one of the eight at
      some level, coins, the starter upgraded, the welcome seen) loads
      in this build with every level kept, nothing repaired, and the
      save as main wrote it.
   2. A level reached again pays nothing twice: each of the eight at its
      level and below pays 0; a higher one pays only the levels above;
      the two new ones pay once, and again after a reload pay nothing.
   3. A save from this build with the new levels won loads in main's
      save.js without throwing, and main keeps the eight's levels
      (what main does with the two new ones is reported: it drops them
      if it writes the save back, a rollback only).
   4. The switch is not in the save: save.js has no switch, so the new
      levels are kept whether the park twice the size is on or not.
   Known answer: this build with one level's id renamed (donut to
   donuts in LOOP.PARK) loses that level from main's save, caught.

   node game/test/park2/saves.js   writes review/park2/saves.json */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LOOP } from '../../src/tune.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
let failed = 0; const out = {};
const say = (ok, text) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'park2-main-'));
const ref = process.env.MAIN_REF || 'origin/main';
execFileSync('sh', ['-c', `git -C "${repo}" archive ${ref} crazygames/game/src | tar -x -C "${tmp}"`]);
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const M = await import(pathToFileURL(path.join(tmp, 'crazygames/game/src/loop/save.js')).href);
const B = await import('../../src/loop/save.js');
out.main = execFileSync('git', ['-C', repo, 'rev-parse', '--short', ref]).toString().trim();
function memory() { let held = null; return { getItem: () => held, setItem(k, v) { held = String(v); }, removeItem() { held = null; }, get text() { return held; } }; }
const canon = o => JSON.stringify(o, Object.keys(JSON.parse(JSON.stringify(o))).sort());
const OLD = { donut: 3, eight: 2, slalom: 1, wall: 3, gate: 1, slide: 2, chain: 3, tour: 1 };

/* 1. main's save with the eight's levels won */
const mainStore = memory();
{
  const s = M.createSave({ storage: mainStore });
  for (const [id, lv] of Object.entries(OLD)) s.parkWin(id, lv);
  s.setParkSeen(); s.addCoins(321); s.buyUpgrade && s.buyUpgrade('starter', 'power');
  s.write();
}
const mainText = mainStore.text, mainState = JSON.parse(mainText);
out.mainWon = mainState.park.won;
const load = (Save, text) => { const st = memory(); st.setItem(Save.KEY, text); return { st, s: Save.createSave({ storage: st }) }; };
{
  const { s } = load(B, mainText);
  const kept = Object.entries(OLD).filter(([id, lv]) => s.state.park.won[id] === lv).length;
  out.loaded = { won: s.state.park.won, repaired: s.status.repaired, coins: s.state.coins };
  say(kept === 8, '1. main\'s save with the eight levels won (' + JSON.stringify(OLD) + ') loads with every one kept: ' + kept + ' of 8');
  say(!s.status.repaired && s.state.coins === mainState.coins && s.state.park.seen === true, '1. nothing repaired, the coins (' + s.state.coins + ') and the welcome as main wrote them');
}
/* 2. a level reached again pays nothing twice */
{
  const { st, s } = load(B, mainText), c0 = s.state.coins, again = [];
  for (const [id, lv] of Object.entries(OLD)) for (let k = 1; k <= lv; k++) again.push(s.parkWin(id, k).coins);
  const higher = s.parkWin('eight', 3), C = LOOP.PARK.COINS;
  const ring = s.parkWin('ring', 2), ring2 = s.parkWin('ring', 2), trap = s.parkWin('trap', 1);
  const re = load(B, st.text).s, r1 = re.parkWin('ring', 2), r2 = re.parkWin('trap', 1), r3 = re.parkWin('donut', 3);
  out.pay = { again, higher: higher.coins, ring: ring.coins, ring2: ring2.coins, trap: trap.coins, reload: [r1.coins, r2.coins, r3.coins], coins: re.state.coins - c0 };
  say(again.every(c => c === 0), '2. each of the eight reached again at its level or below pays nothing: ' + again.length + ' times, ' + again.reduce((a, b) => a + b, 0) + ' coins');
  say(higher.coins === C.eight[2], '2. the eight\'s gold, above the silver main won, pays its own ' + C.eight[2] + ' only: ' + higher.coins);
  say(ring.coins === C.ring[0] + C.ring[1] && ring2.coins === 0 && trap.coins === C.trap[0], '2. the new ones pay once: the big loop\'s silver first pays bronze and silver (' + ring.coins + '), again 0 (' + ring2.coins + '); the trap\'s bronze ' + trap.coins);
  say(r1.coins === 0 && r2.coins === 0 && r3.coins === 0 && re.state.park.won.ring === 2 && re.state.park.won.trap === 1, '2. after a reload nothing pays again and the new levels are kept (' + JSON.stringify(re.state.park.won) + ')');
  /* 3. that save in main's save.js */
  let threw = null, back = null;
  try { back = load(M, st.text).s; } catch (e) { threw = String(e); }
  out.inMain = { threw, won: back && back.state.park.won, repaired: back && back.status.repaired };
  say(!threw && Object.entries(OLD).every(([id, lv]) => back.state.park.won[id] === (id === 'eight' ? 3 : lv)), '3. this build\'s save loads in main\'s save.js without throwing and keeps the eight\'s levels');
  console.log('     reported: main ' + (back && back.state.park.won.ring ? 'keeps' : 'drops') + ' the two new levels (' + JSON.stringify(back && back.state.park.won) + ') and calls the save repaired: ' + (back && back.status.repaired) + '; a rollback only');
}
/* 4. no switch in the save */
const saveSrc = fs.readFileSync(path.join(root, 'game/src/loop/save.js'), 'utf8');
say(!/park=2|PARK_TWO|layout\.js/.test(saveSrc) && Object.keys(LOOP.PARK.COINS).includes('ring') && Object.keys(LOOP.PARK.COINS).includes('trap'), '4. save.js reads no switch, and knows the new ids from LOOP.PARK whether the switch is on or not');
/* known answer: an id renamed */
{
  const C = LOOP.PARK.COINS, T = LOOP.PARK.TARGETS;
  C.donuts = C.donut; T.donuts = T.donut; delete C.donut; delete T.donut;
  const R = await import('../../src/loop/save.js?renamed=1');
  const { s } = load(R, mainText);
  const lost = !s.state.park.won.donut;
  C.donut = C.donuts; T.donut = T.donuts; delete C.donuts; delete T.donuts;
  out.known = { won: s.state.park.won, repaired: s.status.repaired };
  say(lost, 'known answer: with donut renamed donuts the same save loses its donut gold (' + JSON.stringify(s.state.park.won) + '): ' + (lost ? 'CAUGHT' : 'MISSED'));
}
fs.mkdirSync(path.join(root, 'review', 'park2'), { recursive: true });
fs.writeFileSync(path.join(root, 'review', 'park2', 'saves.json'), JSON.stringify(out, null, 1));
console.log(failed ? failed + ' failed' : 'all passed');
process.exit(failed ? 1 : 0);
