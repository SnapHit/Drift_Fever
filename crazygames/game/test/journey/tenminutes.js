/* A NEW PLAYER'S FIRST TEN MINUTES, END TO END (5 December 2026, round
   5's "no known bug in the first ten minutes", ROADMAP.md). A stranger's
   address as it ships, from an empty save, on a phone on its side
   (844x390, touch) and on a desktop (1280x720, keys): every step a player
   takes in order, the menus by real clicks on their buttons, the driving
   by a thumb in the park and by the look-ahead driver with a player's
   hands on the career's tracks.
     1. lands driving in the park; a minute of driving there
     2. through the CAREER arch: career track 1 starts
     3. track 1 driven to its results
     4. the results' main button (the next track, or again), driven
     5. to the title; the garage, the career list, the rivals, the Lab,
        each opened and left by its back button
     6. the stunt park from the title, DRIVE, and out through the arch
   At every step: the state the step expects, no page error, no console
   error but the sandbox's music streams, the screen's buttons inside the
   frame, and a picture (review/journey/). Known answer: a page error
   thrown mid run is caught.

   node game/test/journey/tenminutes.js [--sizes 844x390,1280x720]   writes review/journey/tenminutes.json */
import fs from 'node:fs';
import path from 'node:path';
import * as R from '../feel/lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const SIZES = arg('--sizes', '844x390,1280x720').split(',').map(s => { const [width, height] = s.split('x').map(Number); return { width, height, touch: width > height && height < 500 }; });
const OUT = path.join(R.root, 'review', 'journey');
fs.mkdirSync(OUT, { recursive: true });
const Q = 'start=park&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy';
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

/* frames in the page: n of them, a thumb's input each (null: none), drawn or not */
const FRAMES = ({ n, thumb, draw }) => {
  const F = window.__feel, L = window.__loop; F.draw = !!draw; window.__clock = window.__clock || 1000;
  let t = 0;
  for (let i = 0; i < n; i++) {
    if (thumb === 'park') { const k = Math.floor(t * 60); F.inject = { steer: Math.sin(t * 0.9) > 0.3 ? 1 : Math.sin(t * 0.9) < -0.3 ? -1 : 0, throttle: (k % 600) < 520 ? 1 : 0, brake: 0, handbrake: (k % 240) > 200 ? 1 : 0 }; }
    else F.inject = thumb === 'none' ? null : F.inject;
    window.__clock += 1000 / 60; F.frame(window.__clock); t += 1 / 60;
    if (thumb === 'run' && L.app.state === 'results') break;
  }
  if (thumb === 'park') F.inject = null;
  return { state: L.app.state, mode: L.app.spec && L.app.spec.mode, index: L.app.spec && L.app.spec.index, frames: Math.round(t * 60) };
};
const SCREEN = () => {
  const s = document.querySelector('#screens.on'), W = innerWidth, H = innerHeight, out = [];
  const sc = s ? s.querySelector('.screen.on, [data-screen].on') : null;
  if (s) for (const b of s.querySelectorAll('button')) {
    const r = b.getBoundingClientRect(), cs = getComputedStyle(b);
    if (!r.width || cs.visibility === 'hidden' || cs.display === 'none') continue;
    let scroll = false; for (let p = b.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if (/(auto|scroll)/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1) { scroll = true; break; } }
    if (!scroll && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1)) out.push((b.textContent || b.dataset.action || '').trim().slice(0, 20) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round).join(','));
  }
  return { on: !!s, id: s && (s.dataset.screen || (sc && sc.id) || ''), outside: out, buttons: s ? s.querySelectorAll('button').length : 0 };
};

const env = await R.start(), report = {};
try {
  for (const vp of SIZES) {
    const tag = vp.width + 'x' + vp.height, steps = [];
    const pg = await R.openPage(env, { width: vp.width, height: vp.height }, Q, { touch: vp.touch });
    const page = pg.page, consoleErrs = [];
    page.on('console', m => { if (m.type() === 'error' && !/music|media|audio|aac|m4a|decode/i.test(m.text())) consoleErrs.push(m.text().slice(0, 160)); });
    const frames = (n, thumb, draw) => page.evaluate(FRAMES, { n, thumb, draw });
    const shot = name => page.screenshot({ path: path.join(OUT, tag + '-' + String(steps.length).padStart(2, '0') + '-' + name + '.png'), timeout: 240000 });
    const step = async (name, want, extra) => {
      const st = await page.evaluate(() => ({ state: window.__loop.app.state, mode: window.__loop.app.spec && window.__loop.app.spec.mode, index: window.__loop.app.spec && window.__loop.app.spec.index }));
      const sc = await page.evaluate(SCREEN);
      const ok = want(st, sc);
      steps.push({ name, ok, st, screen: sc, errors: pg.errors.slice(), console: consoleErrs.slice(), ...extra });
      say(ok && !pg.errors.length && !sc.outside.length, tag + ' ' + name + ': ' + JSON.stringify(st) + (sc.outside.length ? ' buttons outside the frame ' + sc.outside.join('; ') : '') + (pg.errors.length ? ' ERRORS ' + pg.errors.join(' | ') : ''));
      await shot(name);
    };
    const click = async (action, argv) => {
      const sel = '#screens.on [data-action="' + action + '"]' + (argv !== undefined ? '[data-arg="' + argv + '"]' : '');
      const loc = page.locator(sel).first();
      if (!(await loc.count())) return false;
      await loc.click({ timeout: 10000 }); await frames(20, 'none', false); return true;
    };
    const backFrom = async () => { const b = page.locator('#screens.on [data-action="title"]').first(); if (await b.count()) { await b.click({ timeout: 10000 }); await frames(20, 'none', false); return true; } return false; };

    await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000 });
    await frames(30, 'none', true);
    await step('1 lands in the park', s => s.state === 'free');
    await frames(60 * 60, 'park', false); await frames(2, 'none', true);
    await step('1 a minute driving the park', s => s.state === 'free');
    /* 2. the arch, driven through from its east side */
    await page.evaluate(() => { const F = window.__feel, L = window.__loop, c = F.world.car, ex = L.app.ground.park.exit; c.x = ex.x + 25; c.z = ex.z; c.yaw = Math.PI / 2; c.wvx = -14; c.wvz = 0; c.r = 0; Object.assign(c, { steerDriver: 0, steer: 0, hb: 0, hbGrip: 0, drifting: 0, driftTarget: 0, prevBeta: 0, holdT: 0, heldT: 0, wallHold: 0, slip: 0 }); L.app.exitSide = 0;   /* put at the arch's east side, still and straight: whatever slide the minute in the park left */ F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; });
    await frames(240, 'keep', false);
    await page.evaluate(() => { window.__feel.inject = null; });
    await step('2 through the CAREER arch', s => s.state === 'countdown' && s.mode === 'career' && s.index === 0);
    /* 3. track 1 to its results, the look-ahead driver with a player's hands */
    let r = { frames: 0 };
    if ((await page.evaluate(() => window.__loop.app.state)) === 'countdown') {
      await page.evaluate(() => { const L = window.__loop; window.__feel.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive }); });
      r = await frames(60 * 240, 'run', false);
    }
    await step('3 track 1 driven to its results', s => s.state === 'results', { frames: r.frames });
    const res1 = await page.evaluate(() => { const x = window.__loop.results(); return x && { score: x.score, stars: x.stars }; });
    /* 4. the results' main button */
    const main = await page.evaluate(() => { const b = document.querySelector('#screens.on .btn.primary, #screens.on button.primary'); return b ? { action: b.dataset.action, arg: b.dataset.arg, text: b.textContent.trim().slice(0, 30) } : null; });
    if (main) { await page.locator('#screens.on .btn.primary, #screens.on button.primary').first().click({ timeout: 10000 }); await frames(20, 'none', false); }
    await step('4 the results\' main button (' + (main ? main.text : 'none') + ')', s => !!main && (s.state === 'countdown' || s.state === 'drive' || s.state === 'menu' || s.state === 'garage' || s.state === 'results'), { main, res1 });
    const st4 = await page.evaluate(() => window.__loop.app.state);
    if (st4 === 'countdown' || st4 === 'drive') {
      await page.evaluate(() => { const L = window.__loop; window.__feel.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive }); });
      r = await frames(60 * 240, 'run', false);
      await step('4 that run driven to its results', s => s.state === 'results', { frames: r.frames });
    }
    /* 5. the title and its screens, each left by its back button */
    const toTitle = await click('title');
    await step('5 to the title', s => toTitle && s.state !== 'drive');
    for (const a of ['garage', 'career', 'rivals', 'lab']) {
      const went = await click(a);
      await step('5 ' + a, (s, sc) => went && sc.on);
      const back = await backFrom();
      await step('5 back from ' + a, (s, sc) => back && sc.on);
    }
    /* 6. the stunt park from the title, DRIVE, and out by the arch */
    const toPark = await click('park');
    const drive = await click('free');
    await frames(30, 'none', true);
    await step('6 the stunt park from the title', s => toPark && drive && s.state === 'free');
    await page.evaluate(() => { const F = window.__feel, L = window.__loop, c = F.world.car, ex = L.app.ground.park.exit; c.x = ex.x + 25; c.z = ex.z; c.yaw = Math.PI / 2; c.wvx = -14; c.wvz = 0; c.r = 0; Object.assign(c, { steerDriver: 0, steer: 0, hb: 0, hbGrip: 0, drifting: 0, driftTarget: 0, prevBeta: 0, holdT: 0, heldT: 0, wallHold: 0, slip: 0 }); L.app.exitSide = 0;   /* put at the arch's east side, still and straight: whatever slide the minute in the park left */ F.inject = { steer: 0, throttle: 1, brake: 0, handbrake: 0 }; });
    await frames(240, 'keep', false);
    await page.evaluate(() => { window.__feel.inject = null; });
    await step('6 out through the arch to the career', s => s.state === 'countdown' && s.mode === 'career');
    say(!consoleErrs.length, tag + ' no console errors (' + consoleErrs.slice(0, 3).join(' | ') + ')');
    const gameSeconds = await page.evaluate(() => (window.__clock - 1000) / 1000);
    console.log(tag + ' game time ' + gameSeconds.toFixed(0) + ' s');
    /* known answer: an error thrown inside a frame is seen */
    await page.evaluate(() => { setTimeout(() => { throw new Error('journey known answer'); }, 0); });
    await page.waitForTimeout(200);
    say(pg.errors.some(e => /journey known answer/.test(e)), tag + ' known answer: an error thrown in the page is caught: ' + (pg.errors.some(e => /journey known answer/.test(e)) ? 'CAUGHT' : 'MISSED'));
    report[tag] = { steps, gameSeconds };
    await pg.close();
  }
} finally { await env.close(); }
fs.writeFileSync(path.join(OUT, 'tenminutes.json'), JSON.stringify(report, null, 1));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
