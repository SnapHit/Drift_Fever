/* PRIORITY 3, GHOSTS AND SAVES (briefs/ALL-CARS.md): a paid car's
   handling revision changes with the switch (garage/roster.js carRev,
   CARS2.REV), so neither handling replays the other's ghosts; the old
   ghosts stay in the save under their key; saves are additive. In one
   browser profile, so the save carries from page to page, the light
   hatch bought and chosen:
   1. without the switch, the careful scripted driver runs career track
      1: an old ghost, under career:0, the hatch's roster revision;
   2. with ?cars=2 a run of track 1 races no ghost (the old one is of
      the old handling), and the old one is still in the save, unchanged;
   3. that run records its ghost under first:career:0 with the switch's
      revision (CARS2.REV.hatch);
   4. a run with the switch now races it, and that ghost stepped through
      its whole tape ends with the hash and steps its run recorded, and
      its tape through a run scores the same;
   5. without the switch again a run races the old ghost, never the new
      one, and the save keeps every key it had;
   6. without the switch, a starter run (whose ghosts are also under
      first:) does not replace the hatch's switch ghost unless it beats
      it: with the kept one's score made unbeatable it stays; with it
      made 0 the starter's run takes the slot (so the guard is what kept
      it).
   "Without the switch" asks for ?cars=1 by name, since the switch has
   been the default from 5 December 2026. The pages with the switch put
   the four cars in CARS2.SHIP first, in case it is ever emptied.
   Known answer: the switch's revision put back to the roster's
   (CARS2.REV.hatch 2) races the old ghost with the switch: caught.

   node game/test/cars2/ghosts.js   writes review/cars2/ghosts.json */
import * as C from './lib.js';
import { start } from '../feel/lib.js';
import { CARS2 } from '../../src/tune.js';
import { carById } from '../../src/garage/roster.js';

const env = await start(), out = {};
const SETUP = car => `const L = window.__loop, S = L.save.state; if (!S.cars.hatch) S.cars.hatch = Object.assign({}, S.cars.starter, { paint: 'amber' }); S.car = '${car}'; L.save.setOnboarded();`;
const RUN = car => `return (() => {
  ${SETUP(car)}
  const F = window.__feel; F.draw = false; window.__clock = 1000;
  L.startRun(L.careerSpec(0));
  const raced = L.app.ghost ? { rev: L.app.ghost.state.record.rev, hash: L.app.ghost.state.record.hash, car: L.app.ghost.state.record.car } : null;
  F.setDriver({ drift: null });
  for (let i = 0; i < 60 * 300 && L.app.state !== 'results'; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
  const R = L.results();
  const g = L.save.state.ghosts;
  return { raced, score: R && R.score, hash: R && R.hash, ghosts: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { rev: v.rev, hash: v.hash, score: v.score, steps: v.steps, car: v.car }])), keys: Object.keys(L.save.state) };
})();`;
const RACES = car => `return (() => { ${SETUP(car)} L.startRun(L.careerSpec(0)); const g = L.app.ghost; const r = g ? { rev: g.state.record.rev, hash: g.state.record.hash, car: g.state.record.car } : null; L.action('title'); return r; })();`;
try {
  const ctx = await env.browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
  const open = async q => {
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    await page.addInitScript('window.requestAnimationFrame = function () { return 0; }; window.cancelAnimationFrame = function () {};');
    await page.goto(env.url + '?renderer=webgl2&controls=easy&first=2&start=title&map=0&park=2' + (q ? '&' + q : '') + (/(^|&)cars=/.test(q || '') ? '' : '&cars=1'), { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    if (q && q.includes('cars=2')) await page.evaluate(async () => { await import('/src/tune.js').then(T => { for (const c of ['hatch', 'tourer', 'fastback', 'driftbuild']) if (!T.CARS2.SHIP.includes(c)) T.CARS2.SHIP.push(c); }); });   // every car on the switch (CARS2.SHIP is empty as shipped: the switch's working is measured with them in it)
    return { page, errors };
  };
  let p = await open('');
  await p.page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* none */ } window.__loop.save.reset(); });
  out.plain = await p.page.evaluate(new Function(RUN('hatch')));
  await p.page.close();
  p = await open('cars=2');
  out.onRaces = await p.page.evaluate(new Function(RACES('hatch')));
  out.on = await p.page.evaluate(new Function(RUN('hatch')));
  out.replay = await p.page.evaluate(() => {
    const L = window.__loop, g = L.save.ghost('first:career:0');
    if (!g) return null;
    const tape = g.tape.map(e => ({ n: e[0], s: e[1], t: e[2], b: e[3], h: e[4] }));
    L.startRun(L.careerSpec(0));
    const gh = L.app.ghost; let stepped = null;
    if (gh) { gh.reset(); while (!gh.state.done) gh.step(); stepped = { hash: gh.hash(), steps: gh.state.steps }; }
    L.action('title');
    const R = L.replayRun(L.careerSpec(0), tape);
    return { stepped, recorded: g.hash, recordedSteps: g.steps, score: R && R.score, recordedScore: g.score };
  });
  out.onRacesAfter = await p.page.evaluate(new Function(RACES('hatch')));
  out.known = await p.page.evaluate(new Function(`return (async () => { const T = await import('/src/tune.js'); const was = T.CARS2.REV.hatch; T.CARS2.REV.hatch = ${carById('hatch').rev}; const L = window.__loop, g = L.save.state.ghosts['first:career:0']; delete L.save.state.ghosts['first:career:0']; const r = (${RACES('hatch').replace(/^return /, '').replace(/;$/, '')}); L.save.state.ghosts['first:career:0'] = g; T.CARS2.REV.hatch = was; return r; })();`));
  const errOn = p.errors.slice(); await p.page.close();
  p = await open('');
  out.offAfter = await p.page.evaluate(new Function(RACES('hatch')));
  out.keysAfter = await p.page.evaluate(() => ({ keys: Object.keys(window.__loop.save.state), ghosts: Object.keys(window.__loop.save.state.ghosts) }));
  /* 6: the starter without the switch, against the hatch's switch ghost in first:career:0 */
  out.guard = await p.page.evaluate(new Function(`return (() => { const L = window.__loop, G = L.save.state.ghosts, g = G['first:career:0']; const was = g.score; g.score = 1e9; return { was }; })();`));
  out.starterHigh = await p.page.evaluate(new Function(RUN('starter')));
  out.guardLow = await p.page.evaluate(new Function(`return (() => { const L = window.__loop, G = L.save.state.ghosts, g = G['first:career:0']; const kept = g.car + ' ' + g.rev; g.score = 0; return { kept }; })();`));
  out.starterLow = await p.page.evaluate(new Function(RUN('starter')));
  out.errors = [...errOn, ...p.errors];
  await p.page.close();
  await ctx.close();
} finally { await env.close(); }

const old = out.plain.ghosts['career:0'], neu = out.on.ghosts['first:career:0'], R = CARS2.REV.hatch;
C.say(!!old && old.rev === carById('hatch').rev && old.car === 'hatch', '1. without the switch the hatch records an old ghost under career:0 (revision ' + (old && old.rev) + ')');
C.say(out.onRaces === null && JSON.stringify(out.on.ghosts['career:0']) === JSON.stringify(old), '2. with ?cars=2 a run races no ghost (' + JSON.stringify(out.onRaces) + '), and the old ghost is still in the save, unchanged');
C.say(!!neu && neu.rev === R && neu.car === 'hatch', '3. that run records its ghost under first:career:0 with the switch\'s revision (' + (neu && neu.rev) + ', CARS2.REV.hatch ' + R + '; ' + (neu && neu.score) + ' points, the old ' + old.score + ')');
const st = out.replay && out.replay.stepped;
C.say(!!st && st.hash === out.replay.recorded && st.steps === out.replay.recordedSteps && out.replay.score === out.replay.recordedScore && !!out.onRacesAfter && out.onRacesAfter.rev === R && out.onRacesAfter.hash === neu.hash, '4. with the switch a run now races it, and it replays as its run did: hash ' + (st && st.hash === out.replay.recorded ? 'the same' : 'DIFFERENT') + ', ' + (st && st.steps) + ' steps against ' + (out.replay && out.replay.recordedSteps) + ', its tape scores ' + (out.replay && out.replay.score) + ' against ' + (out.replay && out.replay.recordedScore));
C.say(!!out.offAfter && out.offAfter.rev === old.rev && out.offAfter.hash === old.hash && out.keysAfter.ghosts.includes('career:0') && out.keysAfter.ghosts.includes('first:career:0') && out.plain.keys.every(k => out.keysAfter.keys.includes(k)), '5. without the switch again a run races the old ghost (revision ' + (out.offAfter && out.offAfter.rev) + '), never the new, and the save keeps every key (' + out.keysAfter.ghosts.join(', ') + ')');
const hi = out.starterHigh.ghosts['first:career:0'], lo = out.starterLow.ghosts['first:career:0'];
C.say(hi.car === 'hatch' && hi.rev === R && lo.car === 'starter', '6. without the switch a starter run (' + out.starterHigh.score + ' points) leaves the hatch\'s switch ghost in first:career:0 when it does not beat it (kept: ' + hi.car + ' ' + hi.rev + '); with that ghost\'s score made 0 the starter takes the slot (' + lo.car + ' ' + lo.rev + ')');
C.say(!!out.known && out.known.rev === old.rev, 'known answer: the switch\'s revision put back to the roster\'s races the old ghost with the switch (' + JSON.stringify(out.known) + '): caught');
C.say(!out.errors.length, 'no page errors (' + out.errors.join(' | ') + ')');
C.writeJson('ghosts.json', out);
console.log(C.failed() ? C.failed() + ' failed' : 'all passed');
process.exit(C.failed() ? 1 : 0);
