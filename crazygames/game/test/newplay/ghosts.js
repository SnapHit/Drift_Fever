/* THE PEDALS' GHOSTS (briefs/NEW-PLAYER.md priority 3): a run on the
   slider and the pedals (?pads=2) records its profile, keeps its ghost
   under its own key (pads:first:career:0) with the profile's revision,
   and replays with that handling; a ghost driven on the buttons is never
   raced against it, nor it against the buttons; saves are additive. As
   round 2's first/ghosts.js, in one browser profile:
   1. on the buttons (?first=2&pads=1: the pedals are the default since
      30 November 2026), the careful
      scripted driver runs career track 1: a ghost under first:career:0;
   2. with ?pads=2 on touch a run of track 1 races no ghost, and the
      buttons' ghost is still in the save, unchanged;
   3. that run records its ghost under pads:first:career:0, controls
      pads, with NEWPLAY.PADS.rev;
   4. a run with ?pads=2 now races it, and that ghost stepped through its
      tape ends with the hash and the steps its run recorded;
   5. on the buttons again a run races the buttons' ghost, never the
      pedals' one, and every key the save had is still there.
   Known answer: the pedals' ghost with its revision changed is not raced.

   node game/test/newplay/ghosts.js   writes review/newplay/ghosts.json */
import path from 'node:path';
import * as F from '../first/lib.js';
import * as N from './lib.js';
import { NEWPLAY } from '../../src/tune.js';

const S = await F.side('branch'), env = await S.R.start(), out = {};
const RUN = `return (() => {
  const L = window.__loop, F = window.__feel; F.draw = false; window.__clock = 1000;
  L.save.setOnboarded(); F.input.touch.show();
  L.startRun(L.careerSpec(0));
  const profile = L.profile().controls;
  const raced = L.app.ghost ? { rev: L.app.ghost.state.record.rev, hash: L.app.ghost.state.record.hash } : null;
  F.setDriver({ drift: null });
  for (let i = 0; i < 60 * 300 && L.app.state !== 'results'; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); }
  const R = L.results();
  const g = L.save.state.ghosts;
  return { raced, profile, score: R && R.score, hash: R && R.hash, ghosts: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { rev: v.rev, hash: v.hash, score: v.score, steps: v.steps }])), keys: Object.keys(L.save.state) };
})();`;
const RACES = `return (() => { const L = window.__loop; L.save.setOnboarded(); window.__feel.input.touch.show(); L.startRun(L.careerSpec(0)); const g = L.app.ghost; const r = g ? { rev: g.state.record.rev, padsrev: g.state.record.padsrev, controls: g.state.record.controls, hash: g.state.record.hash } : null; L.action('title'); return r; })();`;
try {
  const ctx = await env.browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const open = async q => {
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    await page.addInitScript('window.requestAnimationFrame = function () { return 0; }; window.cancelAnimationFrame = function () {};');
    await page.goto(env.url + '?renderer=webgl2&controls=easy' + (q ? '&' + q : ''), { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
    return { page, errors };
  };
  let p = await open('first=2&pads=1');
  await p.page.evaluate(() => { try { localStorage.clear(); } catch (e) { /* none */ } window.__loop.save.reset(); });
  out.plain = await p.page.evaluate(new Function(RUN));
  await p.page.close();
  p = await open('first=2&pads=2');
  out.firstRaces = await p.page.evaluate(new Function(RACES));
  out.first = await p.page.evaluate(new Function(RUN));
  /* the new ghost's tape, replayed through a run with the switch */
  out.replay = await p.page.evaluate(() => {
    const L = window.__loop, g = L.save.ghost('pads:first:career:0');
    if (!g) return null;
    const tape = g.tape.map(e => ({ n: e[0], s: e[1], t: e[2], b: e[3], h: e[4] }));
    L.save.setOnboarded(); window.__feel.input.touch.show(); L.startRun(L.careerSpec(0));
    const gh = L.app.ghost; let stepped = null;
    if (gh) { gh.reset(); while (!gh.state.done) gh.step(); stepped = { hash: gh.hash(), steps: gh.state.steps }; }
    L.action('title');
    const R = L.replayRun(L.careerSpec(0), tape);
    return { stepped, recorded: g.hash, recordedSteps: g.steps, score: R && R.score, recordedScore: g.score };
  });
  out.firstRacesAfter = await p.page.evaluate(new Function(RACES));
  /* the known answer: the new ghost's revision put back to the old handling's */
  out.known = await p.page.evaluate(new Function(`return (() => { const L = window.__loop, g = L.save.state.ghosts['pads:first:career:0']; const was = g.padsrev; g.padsrev = was + 1; const r = (${RACES.replace(/^return /, '').replace(/;$/, '')}); g.padsrev = was; return r; })();`));
  const errFirst = p.errors.slice(); await p.page.close();
  p = await open('first=2&pads=1');
  out.plainAfter = await p.page.evaluate(new Function(RACES));
  out.keysAfter = await p.page.evaluate(() => ({ keys: Object.keys(window.__loop.save.state), ghosts: Object.keys(window.__loop.save.state.ghosts) }));
  out.errors = [...errFirst, ...p.errors];
  await p.page.close();
  await ctx.close();
} finally { await env.close(); }

const old = out.plain.ghosts['first:career:0'], neu = out.first.ghosts['pads:first:career:0'];
const nrec = out.first.ghostRecord;
F.say(!!old && out.plain.profile === 'easy', '1. on the buttons the run records a ghost under first:career:0 (profile ' + out.plain.profile + ')');
F.say(out.firstRaces === null && !!out.first.ghosts['first:career:0'] && JSON.stringify(out.first.ghosts['first:career:0']) === JSON.stringify(old) && out.first.profile === 'pads', '2. with ?pads=2 a run of track 1 (profile ' + out.first.profile + ') races no ghost (' + JSON.stringify(out.firstRaces) + '), and the buttons\' ghost is still in the save, unchanged');
F.say(!!neu && !!out.firstRacesAfter && out.firstRacesAfter.controls === 'pads' && out.firstRacesAfter.padsrev === NEWPLAY.PADS.rev, '3. that run records its ghost under pads:first:career:0, controls ' + (out.firstRacesAfter && out.firstRacesAfter.controls) + ', revision ' + (out.firstRacesAfter && out.firstRacesAfter.padsrev) + ' (NEWPLAY.PADS.rev ' + NEWPLAY.PADS.rev + '; ' + (neu && neu.score) + ' points)');
const st = out.replay && out.replay.stepped;
F.say(!!st && st.hash === out.replay.recorded && st.steps === out.replay.recordedSteps && out.replay.score === out.replay.recordedScore && !!out.firstRacesAfter && out.firstRacesAfter.hash === neu.hash, '4. a run with ?pads=2 now races it, and that ghost stepped through its tape ends as its run did: hash ' + (st && st.hash === out.replay.recorded ? 'the same' : 'DIFFERENT') + ', ' + (st && st.steps) + ' steps against ' + (out.replay && out.replay.recordedSteps) + '; its tape through a run scores ' + (out.replay && out.replay.score) + ' against ' + (out.replay && out.replay.recordedScore));
F.say(!!out.plainAfter && out.plainAfter.hash === old.hash && out.plainAfter.controls !== 'pads' && out.keysAfter.ghosts.includes('first:career:0') && out.keysAfter.ghosts.includes('pads:first:career:0') && out.plain.keys.every(k => out.keysAfter.keys.includes(k)), '5. on the buttons again a run races the buttons\' ghost, never the pedals\' one, and the save keeps every key it had (' + out.keysAfter.keys.length + ' keys; ghosts ' + out.keysAfter.ghosts.join(', ') + ')');
F.say(out.known === null, 'known answer: the pedals\' ghost with its revision changed is not raced (' + JSON.stringify(out.known) + ')');
F.say(!out.errors.length, 'no page errors (' + out.errors.join(' | ') + ')');
F.writeJson(path.join(N.dir, 'ghosts.json'), out);
console.log(F.failed() ? F.failed() + ' failed' : 'all passed');
process.exit(F.failed() ? 1 : 0);
