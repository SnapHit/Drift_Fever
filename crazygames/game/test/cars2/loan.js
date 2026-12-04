/* THE PARK'S LOAN IS UNCHANGED BY THE SWITCH (briefs/ALL-CARS.md): the
   drift build lent to a first visit keeps FIRST alone (NEWPLAY.LOAN.first,
   physics/profile.js handlingFor's first branch), never CARS2's numbers
   for a bought drift build. A first visit's page as shipped (an empty
   save lands in the park in the loan), with and without ?cars=2: every
   number of the handling the loan's world reads, VEHICLE and ASSIST,
   the same, with every paid car put in CARS2.SHIP in the page (it is
   empty as shipped), the bought drift build included. Known answer: the loan's first taken away in the page, so
   it is handled as a bought drift build, differs with the switch
   wherever CARS2 has numbers for the drift build.

   node game/test/cars2/loan.js   writes review/cars2/loan.json */
import * as C from './lib.js';
import { start, openPage, PORTRAIT } from '../feel/lib.js';
import { TUNE } from '../../src/tune.js';

const env = await start(), out = {};
const READ = async ({ keys, known, ship }) => {
  const L = window.__loop, F = window.__feel;
  if (ship) { await import('/src/tune.js').then(T => { for (const c of ['hatch', 'tourer', 'fastback', 'driftbuild']) if (!T.CARS2.SHIP.includes(c)) T.CARS2.SHIP.push(c); }); L.action('title'); L.startFree({ loan: true }); }   // the bought drift build on the switch, as the measures put it
  if (known) { const T = await import('/src/tune.js'); T.NEWPLAY.LOAN.first = false; L.action('title'); L.startFree({ loan: true }); }
  const t = F.world.tune, o = { state: L.app.state, loan: !!L.loan(), car: L.carShown().id, V: {}, A: {} };
  for (const k of keys.V) o.V[k] = t.VEHICLE[k];
  for (const k of keys.A) o.A[k] = t.ASSIST[k];
  return o;
};
const keys = { V: Object.keys(TUNE.VEHICLE), A: Object.keys(TUNE.ASSIST) };
try {
  for (const [name, q, known] of [['without', '', false], ['with', 'cars=2', false], ['known', 'cars=2', true]]) {
    const pg = await openPage(env, PORTRAIT, 'first=2&pads=2&park=2&start=park' + (q ? '&' + q : ''), { touch: true });
    out[name] = await pg.page.evaluate(READ, { keys, known, ship: !!q });
    out[name].errors = pg.errors.slice(0, 3);
    await pg.close();
  }
} finally { await env.close(); }
const diff = (a, b) => [...keys.V.filter(k => a.V[k] !== b.V[k]), ...keys.A.filter(k => a.A[k] !== b.A[k])];
const d = diff(out.without, out.with), dk = diff(out.without, out.known);
C.say(out.without.loan && out.with.loan && out.without.state === 'free' && out.with.state === 'free', 'both pages land in the park in the loan (' + out.without.car + ', ' + out.with.car + ')');
C.say(d.length === 0, 'the loan\'s handling with ?cars=2 is the same as without, number for number (' + (keys.V.length + keys.A.length) + ' numbers' + (d.length ? '; differ: ' + d.join(', ') : '') + ')');
C.say(dk.length > 0, 'known answer: the loan handled as a bought drift build differs with the switch on ' + (dk.join(', ') || 'nothing') + ': ' + (dk.length ? 'CAUGHT' : 'MISSED (CARS2 has no numbers for the drift build)'));
C.say(!out.without.errors.length && !out.with.errors.length, 'no page errors');
C.writeJson('loan.json', out);
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
