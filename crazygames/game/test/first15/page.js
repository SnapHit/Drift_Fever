/* THE GOAL IN A RUN AND THE REASON TO GO AGAIN, IN THE PAGE (the first
   fifteen minutes, 5 December 2026). A stranger's address as it ships,
   from an empty save, on a phone on its side and upright and on a desktop: out of the
   park by its way out, career track 1 driven by the look-ahead driver
   with a player's hands. Every second of the run the line under the
   total is read against the score and the run's own targets (it names
   the next star's points), and its box against the HUD's buttons, the
   map and the speed (it touches none), and against any callout up
   (none lies over it: before, a run's callouts sat where it is). At the results the line under GO
   AGAIN names the points short of the next star. Pictures in
   review/first15/.
   Known answer: on a race's grid (Kestrow) the same reading finds no
   star named, caught.

   node game/test/first15/page.js */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';

const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy';
const OUT = path.join(R.root, 'review', 'first15');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };
const READ = () => {
  const L = window.__loop, F = window.__feel, T = L.app.targets, score = F.scoring.state.total, el = document.querySelector('#toBeat'), rg = document.createRange(); rg.selectNodeContents(el); const r = rg.getBoundingClientRect();   // the words' own box: the element spans the screen
  let n = 0; for (const t of T) if (score >= t) n++;
  const hits = [];
  for (const o of document.querySelectorAll('#hud button, #map, canvas.map, #speed, #lap, #clock')) { const q = o.getBoundingClientRect(), cs = getComputedStyle(o); if (!q.width || o.hidden || cs.display === 'none' || cs.visibility === 'hidden') continue; if (r.width && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) hits.push(o.id || o.className || o.tagName); }
  const co = [...document.querySelectorAll('#callouts > *')].filter(x => x.getBoundingClientRect().height > 0)[0]; let call = null;
  if (co && r.width) { const g = document.createRange(); g.selectNodeContents(co); const q = g.getBoundingClientRect(); call = r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; }
  return { call, state: L.app.state, score: Math.round(score), stars: n, next: n < T.length ? Math.round(T[n]) : null, text: el.textContent, hits, inside: r.left >= 0 && r.right <= innerWidth, w: Math.round(r.width) };
};
const names = s => s.next !== null && s.text === s.next.toLocaleString('en-AU') + ' for ' + (s.stars + 1) + ' star' + (s.stars ? 's' : '');
const FRAMES = ({ n, draw }) => { const F = window.__feel; F.draw = !!draw; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); if (window.__loop.app.state === 'results') break; } return window.__loop.app.state; };

const env = await R.start(), report = {};
try {
  for (const vp of [{ width: 844, height: 390, touch: true }, { width: 390, height: 844, touch: true }, { width: 1280, height: 720, touch: false }]) {
    const tag = vp.width + 'x' + vp.height;
    const pg = await R.openPage(env, { width: vp.width, height: vp.height }, Q, { touch: vp.touch }), page = pg.page;
    await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    await page.evaluate(() => { window.__clock = window.__clock || 1000; window.__loop.action('park-exit'); });
    await page.evaluate(FRAMES, { n: 5, draw: false });
    await page.evaluate(() => { const L = window.__loop; window.__feel.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive }); });
    const seen = [];
    let st = 'countdown', shot = false;
    for (let s = 0; s < 240 && st !== 'results'; s++) {
      st = await page.evaluate(FRAMES, { n: 60, draw: false });
      if (st === 'results') break;
      const r = await page.evaluate(READ); seen.push(r);
      if (!shot && r.stars >= 1 && r.state === 'drive') { shot = true; await page.evaluate(FRAMES, { n: 2, draw: true }); await page.screenshot({ path: path.join(OUT, tag + '-run.png'), timeout: 240000 }); }
    }
    const live = seen.filter(r => r.next !== null), wrong = live.filter(r => !names(r)), hit = seen.filter(r => r.hits.length || !r.inside);
    say(live.length > 10 && !wrong.length, tag + ' the line names the next star in ' + (live.length - wrong.length) + ' of ' + live.length + ' readings (stars passed in the run: ' + Math.max(...seen.map(r => r.stars)) + ')' + (wrong[0] ? ' first wrong: ' + JSON.stringify(wrong[0]) : ''));
    say(new Set(live.map(r => r.text)).size >= 2, tag + ' it moved on as stars were won: ' + [...new Set(seen.map(r => r.text))].join(' | '));
    say(!hit.length, tag + ' it touches no button, map, lap or speed and stays in the frame (' + hit.length + ' of ' + seen.length + ' readings; widest ' + Math.max(...seen.map(r => r.w)) + ' px)' + (hit[0] ? ' ' + JSON.stringify(hit[0].hits) : ''));
    const bad = seen.find(r => r.call); if (bad) console.log('  ' + JSON.stringify(bad));
    const calls = seen.filter(r => r.call !== null);
    say(calls.length > 0 && !calls.some(r => r.call), tag + ' a callout never lies over it (' + calls.filter(r => r.call).length + ' of ' + calls.length + ' readings with a callout up)');
    const res = await page.evaluate(() => { const x = window.__loop.results(), T = window.__loop.app.targets, again = document.querySelector('#screens.on .nxt[data-action="again"] small'), b = again || document.querySelector('#screens.on .need');   /* on the button when GO AGAIN is the next step, under the stars when it is not (23 December 2026) */ const r = b && b.getBoundingClientRect(), p = b && b.parentElement.getBoundingClientRect(); return { score: x.score, stars: x.stars, targets: T.map(Math.round), line: b && b.textContent, fits: !!r && r.left >= p.left && r.right <= p.right }; });
    const short = res.stars < 3 ? Math.max(1, Math.ceil(res.targets[res.stars] - res.score)) : null;
    say(short === null ? res.line === null || res.line === 'Beat your best' : res.line === short.toLocaleString('en-AU') + ' more point' + (short === 1 ? '' : 's') + ' for ' + (res.stars + 1) + ' star' + (res.stars ? 's' : ''), tag + ' results, ' + Math.round(res.score) + ' points and ' + res.stars + ' stars of ' + res.targets.join(', ') + ': GO AGAIN reads "' + res.line + '"');
    say(res.fits || short === null, tag + ' that line sits inside its button');
    await page.screenshot({ path: path.join(OUT, tag + '-results.png'), timeout: 240000 });
    /* known answer: a race's grid names no star */
    const k = await page.evaluate(({ FR, RD }) => { const L = window.__loop; L.action('battle', L.RIVALS[0].id); new Function('return ' + FR)()({ n: 5, draw: false }); return L.app.spec && L.app.spec.mode === 'battle' ? new Function('return ' + RD)()() : null; }, { FR: FRAMES.toString(), RD: READ.toString() });
    say(!!k && !names(k), tag + ' known answer: on Kestrow\'s grid no star is named ("' + (k ? k.text : 'no race') + '"), caught');
    say(!pg.errors.length, tag + ' no page errors ' + pg.errors.slice(0, 2).join(' | '));
    report[tag] = { seen, res, known: k };
    await pg.close();
  }
} finally { await env.close(); }
fs.writeFileSync(path.join(OUT, 'page.json'), JSON.stringify(report, null, 1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
