/* A RUN'S HUD FITS WITH THE MAP (4 December 2026). The corner map has
   been on in every run since 30 November; it was placed clear of the
   score, the HUD buttons and the controls (newplay/map.js), but not of
   what a run shows over the top of the screen for a while: the
   countdown's heading and missions, a race's first line ("Slide close
   to him..."), its points pill. As shipped (map, slider and pedals,
   round 2), from a save past the first run's prompts, in a career run,
   a race with Kestrow and the daily, each at the countdown, 1 s after
   GO (the countdown's heading and missions still up) and 4 s after, at
   four sizes: no two pieces overlap and nothing leaves the
   screen. The race's meter rides over the cars and is left out.
   Known answer: main before this change (MAIN_REF=f2124c8) puts the
   race's first line over the map at 390x844, caught.

   node game/test/newplay/runfit.js   writes review/newplay/runfit.json */
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as N from './lib.js';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..', '..', '..'), repo = path.resolve(root, '..');
const SIZES = [{ width: 390, height: 844 }, { width: 360, height: 780 }, { width: 844, height: 390 }, { width: 1280, height: 720 }];
const Q = 'start=title&map=1&pads=2&first=2';
const RUNS = { career: 'L.startRun(L.careerSpec(0))', race: "L.startRun(L.battleSpec('r1'))", daily: 'L.startRun(L.dailySpec())' };

const PAGE = run => `return (async () => {
  const F = window.__feel, L = window.__loop; F.draw = false; window.__clock = window.__clock || 1000;
  const frames = n => { for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  L.save.setOnboarded(); frames(2);
  const R = s => { const e = document.querySelector(s); if (!e || e.hidden || e.closest('[hidden]')) return null; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
  const T = (...ss) => { const rs = ss.map(q => { const e = document.querySelector(q); if (!e || !e.textContent) return null; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; }).filter(Boolean); if (!rs.length) return null; const x = Math.min(...rs.map(r => r.x)), y = Math.min(...rs.map(r => r.y)); return { x, y, w: Math.max(...rs.map(r => r.x + r.w)) - x, h: Math.max(...rs.map(r => r.y + r.h)) - y }; };
  const pieces = () => ({ map: R('#map'), missions: R('#missions'), first: R('#prompt1'), vs: R('#vs'), lap: T('#lap', '#clock'), score: T('#totalN', '#totalL'), speed: R('#readout'), exit: R('#exit'), fs: R('#fs'), snd: R('#snd'), restart: R('#restart'),
    prompt: R('#onboard .prompt'), info: R('#onboard .info'), skip: R('#skip'), slider: R('#pads .slider'), brake: R('#pads .brake'), go: R('#pads .go') });
  { const t = document.querySelector('#totalN'); }
  ${RUNS[run]}; frames(30);
  const count = pieces();
  L.skipCountdown(); F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; frames(60);
  await new Promise(r => setTimeout(r, 400));
  const go = pieces();
  frames(180);
  { const t = document.querySelector('#totalN'); t.textContent = '6961'; t.dataset.len = '4'; }   // a race's total by its end
  await new Promise(r => setTimeout(r, 400));
  const mid = pieces();
  F.inject = null; L.action('title');
  return { count, go, mid };
})();`;

function overlaps(a, b) { return a && b && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5; }
function judge(p, vw, vh) {
  const bad = [], names = Object.keys(p).filter(k => p[k]);
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) if (overlaps(p[names[i]], p[names[j]])) bad.push(names[i] + ' over ' + names[j]);
  for (const n of names) { const r = p[n]; if (r.x < -0.5 || r.y < -0.5 || r.x + r.w > vw + 0.5 || r.y + r.h > vh + 0.5) bad.push(n + ' off screen'); }
  return bad;
}
async function measure(dir, sizes) {
  const R = await import(pathToFileURL(path.join(dir, 'game/test/feel/lib.js')).href + '?' + path.basename(dir));
  const env = await R.start(), out = {};
  try {
    for (const vp of sizes) for (const run of Object.keys(RUNS)) {
      const pg = await R.openPage(env, vp, Q, { touch: true });
      out[vp.width + 'x' + vp.height + ' ' + run] = { ...(await pg.page.evaluate(new Function(PAGE(run)))), errors: pg.errors.slice(0, 3) };
      await pg.close();
    }
  } finally { await env.close(); }
  return out;
}

const now = await measure(root, SIZES), report = {};
for (const [k, r] of Object.entries(now)) {
  const [vw, vh] = k.split(' ')[0].split('x').map(Number);
  const a = judge(r.count, vw, vh), g = judge(r.go, vw, vh), b = judge(r.mid, vw, vh);
  report[k] = { countdown: a, go: g, running: b };
  N.say(a.length === 0, k + ', the countdown: ' + (a.join(', ') || 'clear'));
  N.say(g.length === 0, k + ', 1 s after GO: ' + (g.join(', ') || 'clear'));
  N.say(b.length === 0, k + ', 4 s after GO: ' + (b.join(', ') || 'clear'));
  N.say(r.errors.length === 0, k + ': no page errors (' + r.errors.join(' | ') + ')');
}
const ref = process.env.MAIN_REF || 'f2124c8';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'runfit-'));
execFileSync('sh', ['-c', `git -C "${repo}" archive ${ref} crazygames music 2>/dev/null | tar -x -C "${tmp}" || git -C "${repo}" archive ${ref} crazygames | tar -x -C "${tmp}"`]);
fs.symlinkSync(fs.realpathSync(path.join(root, 'node_modules')), path.join(tmp, 'crazygames', 'node_modules'));
const old = await measure(path.join(tmp, 'crazygames'), [SIZES[0]]);
const o = old['390x844 race'], ob = [...judge(o.count, 390, 844), ...judge(o.go, 390, 844), ...judge(o.mid, 390, 844)].filter(x => /map/.test(x));
N.say(ob.length > 0, 'known answer: ' + ref + ' at 390x844 in the race: ' + (ob.join(', ') || 'clear') + ': ' + (ob.length ? 'CAUGHT' : 'MISSED'));
N.writeJson(path.join(N.dir, 'runfit.json'), { report, now, old });
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
