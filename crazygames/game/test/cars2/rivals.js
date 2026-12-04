/* RULE 1 AND MEASURE 5, A RIVAL'S OWN WORLD WITH THE SWITCH
   (briefs/ALL-CARS.md): a rival reads only his own tune, so his race is
   the same to the bit with ?cars=2 as without and as on main, whatever
   the player drives. Each of the six races, the player in a paid car on
   the new handling with the switch (the fastback fully upgraded, and
   the drift build, which three of them drive or face), driven to the
   results by the game's own mixed scripted player, on three sides in one
   browser: main (out of git), this branch without the switch, and this
   branch with it. His own points (his driving's, at his share) and his
   world's hash must agree on all three; his total adds the lead bonus,
   which is won against the player and so moves with the player's car,
   and is reported. The player's run must agree between main and this
   branch without the switch; with it, it differs (it is the point).
   With the switch the four cars are put in CARS2.SHIP in the page (it is
   empty as the build session shipped it); a fourth side, the switch as
   shipped, must be the same to the bit as without it when SHIP is empty,
   and as the four put in SHIP in the page when all four are in it (the
   reviewer's merge on 4 December), player and rival.
   Known answer: Varsk (the fastback) with one driving number moved one
   per cent (his ENTRY) no longer agrees.

   node game/test/cars2/rivals.js   writes review/cars2/rivals.json */
import * as F from '../first/lib.js';
import * as C from './lib.js';
import { CARS2 } from '../../src/tune.js';
const SHIPPED_ALL = ['hatch', 'tourer', 'fastback', 'driftbuild'].every(c => CARS2.SHIP.includes(c));

const IDS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
const CAR = { car: 'fastback', up: { power: 3, grip: 3, steer: 3 } };
/* ship: the four cars put in CARS2.SHIP in the page (empty as shipped); without it the switch changes nothing for a paid car */
async function sideRuns(sideName, query, tweak, ship) {
  const S = await F.side(sideName), env = await S.R.start(), out = {};
  try {
    for (const id of (tweak ? ['r3'] : IDS)) {
      const pg = await S.R.openPage(env, { width: 640, height: 360 }, 'first=2' + (query ? '&' + query : ''));
      if (ship) await pg.page.evaluate(async () => { await import('/src/tune.js').then(T => { for (const c of ['hatch', 'tourer', 'fastback', 'driftbuild']) if (!T.CARS2.SHIP.includes(c)) T.CARS2.SHIP.push(c); }); });
      const r = await pg.page.evaluate(({ id, tweak, car }) => {
        const Lp = window.__loop, F = window.__feel; F.draw = false; window.__clock = 1000;
        try { localStorage.clear(); } catch (e) { /* none */ }
        Lp.save.reset(); Lp.save.setOnboarded();
        const st = Lp.save.state; st.cars[car.car] = Object.assign({}, st.cars.starter, { paint: 'amber', up: car.up }); st.car = car.car;
        if (tweak) { const d = Lp.RIVALS.find(x => x.id === id); d.drive.ENTRY = (d.drive.ENTRY || 25) * 1.01; }
        Lp.startRun(Lp.battleSpec(id));
        const hold = F.world.tune ? F.world.tune.VEHICLE.HOLD_CRUISE : null;
        F.setDriver({ player: 'mixed' });
        for (let i = 0; i < 60 * 240 && Lp.app.state !== 'results'; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
        const o = Lp.results();
        const R = Lp.rival();
        return o ? { score: o.score, steps: o.steps, hash: o.hash, rival: o.rival ? o.rival.total : null, rivalHash: R ? R.hash() : null, rivalPoints: R ? R.points() : null, seconds: +o.seconds.toFixed(3), car: Lp.save.state.car, hold } : null;
      }, { id, tweak: !!tweak, car: CAR });
      if (r) r.errors = pg.errors.length;
      out[id] = r;
      await pg.close();
    }
  } finally { await env.close(); }
  return out;
}
const main = await sideRuns('main', ''), plain = await sideRuns('branch', ''), on = await sideRuns('branch', 'cars=2', false, true), moved = await sideRuns('branch', 'cars=2', true, true), shipped = await sideRuns('branch', 'cars=2');
const his = r => r && JSON.stringify([r.rivalPoints, r.rivalHash]), mine = r => r && JSON.stringify([r.score, r.steps, r.hash]);
for (const id of IDS) {
  const a = main[id], b = plain[id], c = on[id];
  C.say(!!a && his(a) === his(b) && his(a) === his(c) && !a.errors && !b.errors && !c.errors, id + ': his race the same to the bit on main (' + F.mainCommit() + '), this branch, and this branch with ?cars=2 (the player in the full fastback, held cruise ' + (c && c.hold) + ' with, ' + (b && b.hold) + ' without): his own points ' + (a ? [a, b, c].map(r => r && Math.round(r.rivalPoints)).join(', ') + ', hash ' + (a.rivalHash === (b && b.rivalHash) && a.rivalHash === (c && c.rivalHash) ? 'the same' : 'DIFFERENT') + ' (his totals with the lead bonus won against the player ' + [a, b, c].map(r => r && r.rival).join(', ') + ')' : 'no result'));
  /* as shipped: with CARS2.SHIP empty the switch must change nothing; with all four in it (the reviewer's merge, 4 December) it must be the same to the bit as the four put in SHIP in the page */
  const ref = SHIPPED_ALL ? c : b;
  C.say(!!shipped[id] && mine(shipped[id]) === mine(ref) && his(shipped[id]) === his(ref), id + ': as shipped (CARS2.SHIP ' + (SHIPPED_ALL ? 'all four' : 'empty') + ') the switch ' + (SHIPPED_ALL ? 'drives the player as the four put in SHIP in the page' : 'changes nothing') + ': the player\'s run and his the same to the bit (' + (shipped[id] ? shipped[id].score : '-') + ')');
  C.say(!!a && mine(a) === mine(b), id + ': the player\'s run the same to the bit on main and this branch without the switch: ' + (a ? a.score + ' in ' + a.steps + ' steps' : '-') + ' and ' + (b ? b.score + ' in ' + b.steps + ' steps' : '-') + '; with it ' + (c ? c.score + ' in ' + c.steps + ' steps' : '-'));
}
C.say(his(moved.r3) !== his(on.r3), 'known answer: Varsk with his ENTRY moved one per cent races otherwise (his own points ' + (moved.r3 ? Math.round(moved.r3.rivalPoints) : '-') + ' against ' + (on.r3 ? Math.round(on.r3.rivalPoints) : '-') + '): ' + (his(moved.r3) !== his(on.r3) ? 'CAUGHT' : 'MISSED'));
C.writeJson('rivals.json', { main: F.mainCommit(), mainSide: main, branch: plain, on, moved, shipped });
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
