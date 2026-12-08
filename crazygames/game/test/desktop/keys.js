/* THE GAME BY KEYS ALONE (8 December 2026, the author after a desktop
   play: "we're currently forcing the player to switch from using keys to
   using their mouse ... we need to make it all key-based more like
   regular PC gaming and then make it subtly clear to the players which
   keys do what ... a pulsing nudge to make the game fullscreen as soon as
   it loads"). At 1280x720 with a mouse's fine pointer, from the title, by
   keyboard.press only:
   1. the title (a first visit's) shows the ring on its main button from the start, the key
      legend (briefs/MENUS.md: SELECT ENTER, FULL SCREEN F; it replaced the keys line of 8
      December), and the full screen row pulsing;
   2. Down, S, Up and W move the ring up and down the list; Right, Left, D and A move it along
      the options' row; ENTER on STUNT PARK opens its list; ESC comes back to the title;
   3. ENTER on CAREER (a first visit's main button) starts a run, its key
      prompts up; in it the HUD's full screen
      button pulses and the exit and full screen buttons carry ESC and F;
      ESC goes to the title;
   4. F asks for full screen (requestFullscreen called on the game);
   5. a mouse click takes the ring away; a key brings it back.
   Known answer: a touch screen (coarse pointer) gets no ring, no key
   legend and no pulse on the title.

   node game/test/desktop/keys.js */
import * as R from '../feel/lib.js';

let fails = 0;
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); return ok; };
const READ = () => {
  const s = document.querySelector('#screens'), f = s.querySelector('.padfocus');
  const fsb = s.querySelector('[data-action="fullscreen"]'), fs = document.querySelector('#fs'), ex = document.querySelector('#exit');
  const cap = (el, which) => el ? getComputedStyle(el, which).content : null;
  const lg = s.querySelector('.legend .k'), legend = lg && lg.checkVisibility() ? lg.innerText.replace(/\s+/g, ' ').trim() : '';
  return { state: window.__loop.app.state, open: s.classList.contains('on'), focus: f ? f.dataset.action : null, keys: /SELECT ENTER/.test(legend), legend,
    fsbNudge: !!(fsb && fsb.classList.contains('nudge')), fsbKey: /FULL SCREEN F/.test(legend), hudNudge: !!(fs && fs.classList.contains('nudge')),
    exitCap: cap(ex, '::before'), fsCap: cap(fs, '::before'), fsCalls: window.__fsCalls || 0, locked: window.__lock ? window.__lock.join(',') : '', fsOn: !!document.fullscreenElement };
};
const env = await R.start();
const out = {};
try {
  const init = () => { window.__fsCalls = 0; const o = Element.prototype.requestFullscreen; Element.prototype.requestFullscreen = function () { window.__fsCalls++; return o ? o.apply(this, arguments).catch(() => {}) : Promise.resolve(); }; try { const K = navigator.keyboard || (Object.defineProperty(navigator, 'keyboard', { value: {}, configurable: true }), navigator.keyboard); K.lock = function (keys) { window.__lock = keys || []; return Promise.resolve(); }; } catch (e) {} };
  const pg = await R.openPage(env, { width: 1280, height: 720 }, 'start=title', { init });
  const page = pg.page, read = () => page.evaluate(READ), wait = ms => page.waitForTimeout(ms);
  const frames = n => page.evaluate(k => { const F = window.__feel; if (window.__clock === undefined) window.__clock = performance.now(); for (let i = 0; i < k; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } }, n);
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'title', null, { timeout: 180000 });
  await wait(400); await frames(2);
  out.t0 = await read();
  say(out.t0.focus === 'first' && out.t0.keys && out.t0.fsbNudge && out.t0.fsbKey, '1. the title: the ring on its main button (' + out.t0.focus + '), the legend "' + out.t0.legend + '", full screen pulsing ' + out.t0.fsbNudge);
  /* a first visit's title: a column, CAREER on top (ui/screens.js), the options in two columns under it */
  const seq = [];
  for (const k of ['ArrowDown', 'KeyS', 'ArrowUp', 'KeyW', 'KeyS']) { await page.keyboard.press(k); await wait(80); seq.push((await read()).focus); }
  const [d1, s1, u1, w1, s2] = seq;
  say(d1 === 'daily' && s1 === 'rivals' && u1 === d1 && w1 === 'first' && s2 === d1, '2. the ring moves up and down the list by the arrows and W S, and back again: ' + seq.join(' '));
  for (let i = 0; i < 12 && (await read()).focus !== 'fullscreen'; i++) { await page.keyboard.press('ArrowDown'); await wait(60); }
  const along = [(await read()).focus];
  for (const k of ['ArrowRight', 'ArrowLeft', 'KeyD', 'KeyA']) { await page.keyboard.press(k); await wait(80); along.push((await read()).focus); }
  say(along[0] === 'fullscreen' && along[1] === 'sound' && along[2] === 'fullscreen' && along[3] === 'sound' && along[4] === 'fullscreen', '2. along the options by Right, Left, D and A: ' + along.join(' '));
  for (let i = 0; i < 12 && (await read()).focus !== 'park'; i++) { await page.keyboard.press('ArrowUp'); await wait(60); }
  await page.keyboard.press('Enter'); await wait(400);
  out.list = await read();
  say(out.list.state === 'park' && out.list.open, '2. ENTER on STUNT PARK opens its list (' + out.list.state + ')');
  await page.keyboard.press('Escape'); await wait(400);
  out.back = await read();
  say(out.back.state === 'title', '2. ESC comes back to the title (' + out.back.state + ')');
  for (let i = 0; i < 6 && (await read()).focus !== 'first'; i++) { await page.keyboard.press('ArrowUp'); await wait(80); }
  out.top = await read();
  await page.keyboard.press('Enter'); await wait(800);
  await frames(90);   /* the probes' pages draw only when stepped */
  out.run = await read();
  say((out.run.state === 'countdown' || out.run.state === 'drive') && out.top.focus === 'first', '3. ENTER on CAREER, start here, starts a run (' + out.top.focus + ' then ' + out.run.state + ')');
  say(out.run.hudNudge && /ESC/.test(out.run.exitCap) && /F/.test(out.run.fsCap), '3. in the run the full screen button pulses (' + out.run.hudNudge + ') and the buttons carry ' + out.run.exitCap + ' and ' + out.run.fsCap);
  await page.keyboard.press('KeyF'); await wait(300);
  out.f = await read();
  say(out.f.fsCalls >= 1, '4. F asks for full screen (' + out.f.fsCalls + ' call)');
  say(out.f.fsOn && out.f.locked === 'Escape', '4. in full screen ESC is locked to the game, so ESC goes back and never drops full screen (full screen ' + out.f.fsOn + ', locked "' + out.f.locked + '")');
  await page.evaluate(() => document.exitFullscreen && document.fullscreenElement && document.exitFullscreen().catch(() => {})); await wait(300);
  await page.keyboard.press('Escape'); await wait(600);
  out.esc = await read();
  say(out.esc.state === 'title', '3. ESC in the run goes to the title (' + out.esc.state + ')');
  await frames(2); await page.mouse.click(5, 5); await wait(150); await frames(2);
  out.mouse = await read();
  await page.keyboard.press('ArrowDown'); await wait(120); await frames(2);
  out.key = await read();
  say(out.mouse.focus === null && out.key.focus !== null, '5. a mouse click takes the ring away (' + out.mouse.focus + '), a key brings it back (' + out.key.focus + ')');
  say(!pg.errors.length, 'no page errors (' + pg.errors.slice(0, 2).join(' | ') + ')');
  await pg.close();
  const tp = await R.openPage(env, { width: 844, height: 390 }, 'start=title', { touch: true });
  await tp.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'title', null, { timeout: 180000 });
  await tp.page.waitForTimeout(400);
  out.touch = await tp.page.evaluate(READ);
  say(out.touch.focus === null && !out.touch.keys && !out.touch.fsbNudge && !out.touch.legend, 'known answer: a touch screen gets no ring, key legend or pulse on the title (' + JSON.stringify({ focus: out.touch.focus, legend: out.touch.legend, nudge: out.touch.fsbNudge }) + ')');
  await tp.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
