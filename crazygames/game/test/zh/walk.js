/* THE WALK THROUGH EVERY SCREEN AND STATE, shared by zh/coverage.js and
   es/coverage.js (moved here from zh/coverage.js unchanged for the
   Spanish round, briefs/SPANISH.md, with one state more: the title's
   language choice open). walk(lang, sizes) opens the shipped game with
   ?lang= at each size and returns every visible text node of every
   state, with where it was. */
import { start, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';

/* in the page: everything the walk needs */
export const SETUP = () => {
  const F = window.__feel, L = window.__loop;
  window.__clock = window.__clock || 1000;
  const frames = (n, draw) => { F.draw = !!draw; for (let i = 0; i < n; i++) { window.__clock += 1000 / 60; F.frame(window.__clock); } };
  const pathOf = e => { const p = []; for (let q = e; q && q !== document.body && p.length < 4; q = q.parentElement) p.unshift(q.id ? '#' + q.id : q.tagName.toLowerCase() + (q.classList.length ? '.' + [...q.classList].slice(0, 2).join('.') : '')); return p.join(' > '); };
  const states = [];
  const gather = name => {
    const out = [], seen = new Set();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!t) continue;
      const p = n.parentElement; if (!p || p.closest('script, style, #fail') || !p.checkVisibility({ visibilityProperty: true })) continue;
      const where = pathOf(p), k = t + '|' + where; if (seen.has(k)) continue; seen.add(k);
      out.push({ t, where, cap: !!p.closest('kbd'), build: !!p.closest('.build'), code: !!p.closest('.code') });
    }
    for (const i of document.querySelectorAll('input')) if (i.checkVisibility({ visibilityProperty: true })) { if (i.value) out.push({ t: i.value, where: pathOf(i), input: true }); if (i.placeholder) out.push({ t: i.placeholder, where: pathOf(i) + '[placeholder]' }); }
    states.push({ name, texts: out });
  };
  /* every detail of the screen up: each row's own, through the event the screens listen for */
  const details = name => {
    const scr = document.querySelector('#screens'); if (!scr) return;
    gather(name);
    const rows = [...scr.querySelectorAll('[data-d]')];
    for (const b of rows) { scr.dispatchEvent(new CustomEvent('menufocus', { detail: b })); gather(name + ' / detail ' + b.dataset.d); }
  };
  window.__z = { F, L, frames, gather, details, states };
  return true;
};

export const WALK = async ({ touch }) => {
  const { F, L, frames, gather, details, states } = window.__z, H = F.hud, S = L.save;
  const settle = ms => new Promise(r => setTimeout(r, ms));
  const C = await import('/src/park/challenges.js');
  const K = L.LOOP.PARK;
  /* 1. the park as it lands, and each guided step */
  frames(30); gather('park: as it lands');
  frames(60 * 4); gather('park: the first step');
  const steps = (K.GUIDE && K.GUIDE.STEPS) || [];
  for (let k = 1; k <= steps.length; k++) {
    S.state.park.course = k; try { S.write && S.write(); } catch (e) {}
    L.startFree(); frames(30); gather('park: step ' + (k + 1) + ', its opening line'); frames(60 * 4); gather('park: step ' + (k + 1));
  }
  /* the purpose line: the steps done, no career run */
  frames(30); gather('park: the purpose line');
  /* a level won, every challenge, through the HUD's own calls with the game's own words */
  for (const c of C.CHALLENGES) {
    const v = K.TARGETS[c.id][2];
    H.parkWon({ id: c.id, label: c.label, level: 'gold', coins: Math.max(...K.COINS[c.id]), seconds: 3 }); H.park({ id: c.id, value: v, level: 3 }, c.label, C.sayValue(c.id, v), 3, 1 / 60);
    await settle(120); gather('park: level won, ' + c.id);
    H.park({ id: c.id, value: Math.round(v / 2), level: 1 }, c.label, C.sayValue(c.id, Math.round(v / 2)), 1, 1 / 60); gather('park: counting, ' + c.id);
  }
  H.parkWon({ id: 'x', label: '', level: 'gold', coins: 0, seconds: 0.001 }); H.park({ id: null, value: 0, level: 0 }, '', '', 0, 1);
  /* the park, live: the count, the bar, the picker, who joined and left, TANDEM! (the live UI's own words, through its probe hooks) */
  const lp = L.live;
  if (lp && lp.enabled && lp.probe) {
    lp.probe.count(3); lp.probe.event({ type: 'join', name: 'Kira' }); document.querySelector('#livebar').hidden = false; document.querySelector('#lpick').hidden = false;
    frames(1); gather('park, live: the count, the bar, the picker, a joined callout');
    document.querySelector('#callouts').textContent = '';
    lp.probe.event({ type: 'left', name: 'Kira' }); gather('park, live: a left callout'); document.querySelector('#callouts').textContent = '';
    lp.tandemFrame(1.6, 0.5); gather('park, live: TANDEM!'); document.querySelector('#callouts').textContent = '';
    lp.probe.count(0); document.querySelector('#livebar').hidden = true; document.querySelector('#lpick').hidden = true;
  }
  /* 2. the park's list, from inside the park, with its live rows */
  L.parkList.open(); frames(2); details('park list (in the park)');
  L.action('live-name', 'Kira'); frames(1); gather('park list: a name taken');
  L.action('live-name', 'x'); frames(1); gather('park list: a name refused');
  L.screens.park(S.state, { inPark: true, live: { name: 'Kira', live: true, code: (await import('/src/live/protocol.js')).roomCode(0), count: 3, roster: [{ id: 2, name: 'Velvet Wombat 27', muted: false, colour: '#19d8ff' }, { id: 3, name: 'Kira', muted: true, colour: '#ff2d8a' }], msg: '', msgBad: false } });
  frames(1); details('park list: live, with others');
  L.parkList.close(); frames(2);
  /* the best shape line: 21 s with the HUD up (on touch upright, and the desktop's own) */
  frames(60 * 21); gather('park: 21 s in, the best shape line');
  /* the Home Screen card (an iPhone's Safari): the full screen button shows how */
  if (touch) { const fs = await import('/src/ui/fullscreen.js'); fs.toggleFullscreen(); frames(1); gather('the Home Screen card'); const hh = document.querySelector('#homehelp'); if (hh) hh.hidden = true; }
  /* 3. the title: a new player's */
  L.action('title'); frames(3); details('title (new player)');
  L.action('park'); frames(2); details('park list (from the title)');
  /* HOW TO PLAY: the first run with its prompts, every prompt on every input, through the onboarding's own steps */
  L.action('onboard'); frames(20); gather('how to play: the countdown');
  const ob = L.onboard;
  const pump = (src, mode, label) => {
    ob.start(src, mode);
    const sc = { drifting: true, lastBank: 999, lastBankMult: 3, clean: 1, total: 0 };
    const recs = [{ steer: 0, throttle: 1, brake: 0, handbrake: 0 }, { steer: 1, throttle: 1, brake: 0, handbrake: 0 }, { steer: 1, throttle: 1, brake: 0, handbrake: 1 }, { steer: 0, throttle: 0, brake: 1, handbrake: 1 }];
    let shownBefore = '';
    for (let i = 0; i < 900 && ob.active; i++) {
      const step = ob.state.step, rec = step === 'go' || step === 'drive' ? recs[0] : step === 'steer' ? recs[1] : step === 'drift' ? recs[2] : step === 'hold' ? { steer: -1, throttle: 1, brake: 0, handbrake: 0 } : recs[3];
      ob.update(1 / 60, { driving: true, record: rec, source: src, scoring: i > 400 ? sc : { drifting: step === 'drift' || step === 'hold', lastBank: 0, lastBankMult: 1, clean: 0 }, cornerAhead: 0, speed: 25 });
      const now = (document.querySelector('#onboard .prompt') || {}).innerHTML + '|' + (document.querySelector('#onboard .info') || {}).innerHTML;
      if (now !== shownBefore) { shownBefore = now; gather('first run prompts, ' + label + ': ' + (ob.state.step || 'info')); }
    }
    ob.stop(false);
  };
  for (const src of ['touch', 'keys', 'pad']) for (const mode of ['pads', 'easy', 'pro']) pump(src, mode, src + ' ' + mode);
  /* 4. a career run: the countdown, GO, the HUD while driving, the results lost */
  L.startRun(L.careerSpec(0)); frames(20); await settle(380); gather('career run: the countdown');
  let n = 0; while (L.app.state === 'countdown' && n++ < 600) frames(1);
  frames(4); gather('career run: GO');
  F.setDriver({ drift: '*' });
  const seen = new Set();
  for (let i = 0; i < 60 * 25; i++) { frames(1); if (i % 3 === 0) { const t = document.querySelector('#hud').innerText; if (!seen.has(t)) { seen.add(t); gather('career run: driving'); } } }
  F.setDriver(null);
  L.finishNow(); frames(30); details('career run: results (as driven)');
  /* the results lost: nothing scored */
  L.startRun(L.careerSpec(0)); L.skipCountdown(); frames(5); F.scoring.state.total = 0; L.finishNow(); frames(30); details('career run: results, no star');
  /* and won: three stars on track 2, a track opened */
  L.startRun(L.careerSpec(1)); L.skipCountdown(); frames(5); F.scoring.state.total = 99999; L.finishNow(); frames(30); details('career run: results, three stars');
  /* 5. the title with a save, and every screen from it */
  S.addCoins(60000);
  L.action('title'); frames(3); details('title (with a save)');
  L.action('langs'); frames(2); gather('title: the language choice open'); L.action('lang', (await import('/src/i18n/index.js')).lang()); frames(2);
  L.action('career'); frames(3); details('career');
  for (const tab of ['0', '1', '2']) { L.action('career-tab', tab); frames(2); details('career, chapter tab ' + tab); }
  L.action('rivals'); frames(3); details('rivals');
  L.action('garage'); frames(3); details('garage: cars');
  for (const tab of ['paint', 'wheels', 'glow', 'smoke', 'upgrades']) { L.action('garage-tab', tab); frames(2); details('garage: ' + tab); }
  L.action('garage'); frames(2);
  for (const b of [...document.querySelectorAll('#screens [data-action="pick-car"]')]) { L.action('pick-car', b.dataset.arg); frames(1); details('garage: car ' + b.dataset.arg); }
  L.action('garage-tab', 'paint'); frames(1); const pb = [...document.querySelectorAll('#screens [data-action="paint"]')].pop(); if (pb) { L.action('paint', pb.dataset.arg); frames(1); details('garage: a paint previewed'); }
  L.action('garage-tab', 'wheels'); frames(1); const wb = [...document.querySelectorAll('#screens [data-action="look"]')].pop(); if (wb) { L.action('look', wb.dataset.arg); frames(1); details('garage: wheels previewed'); }
  L.action('lab'); frames(3); details('track lab');
  L.action('lab-code', 'NOTACODE'); frames(1); gather('track lab: a bad code');
  L.action('lab-copy'); await settle(200); frames(1); gather('track lab: copied');
  /* the daily and a Lab run: countdowns and results */
  L.action('daily'); frames(20); await settle(380); gather('daily: the countdown'); L.skipCountdown(); frames(5); F.scoring.state.total = 1200; L.finishNow(); frames(30); details('daily: results');
  L.action('lab'); frames(2); L.action('lab-drive'); frames(20); await settle(380); gather('lab run: the countdown'); L.skipCountdown(); frames(5); L.finishNow(); frames(30); details('lab run: results');
  /* 6. a race: the countdown, its first line, the drive, the results lost twice (the garage tip) and won */
  const rid = L.RIVALS[0].id;
  L.startRun(L.battleSpec(rid)); frames(20); await settle(380); gather('race: the countdown');
  n = 0; while (L.app.state === 'countdown' && n++ < 600) frames(1);
  F.setDriver({ player: 'mixed', drive: L.RIVALS[0].drive });
  const seen2 = new Set();
  for (let i = 0; i < 60 * 20; i++) { frames(1); if (i % 3 === 0) { const t = document.querySelector('#hud').innerText; if (!seen2.has(t)) { seen2.add(t); gather('race: driving'); } } }
  F.setDriver(null);
  F.scoring.state.total = 0; L.finishNow(); frames(30); details('race: results, lost');
  L.startRun(L.battleSpec(rid)); L.skipCountdown(); frames(5); F.scoring.state.total = 0; L.finishNow(); frames(30); details('race: results, lost again');
  L.startRun(L.battleSpec(rid)); L.skipCountdown(); frames(5); F.scoring.state.total = 99999; L.finishNow(); frames(30); details('race: results, won');
  const r2 = L.RIVALS[1].id;
  L.startRun(L.battleSpec(r2)); L.skipCountdown(); frames(5); F.scoring.state.total = 99999; L.finishNow(); frames(30); details('race 2: results, won');
  L.action('rivals'); frames(3); details('rivals, two beaten');
  L.action('title'); frames(3); details('title (rivals beaten)');
  return states;
};

export async function walk(lang, SIZES) {
  const env = await start(), out = {};
  try {
    for (const size of SIZES) {
      const pg = await openPage(env, { width: size.w, height: size.h }, SHIPPED + '&live=on&lang=' + lang, { touch: size.touch, init: size.init });
      await pg.page.waitForFunction(() => window.__loop && window.__loop.app.state === 'free', null, { timeout: 180000, polling: 200 });
      await pg.page.evaluate(SETUP);
      const states = await pg.page.evaluate(WALK, { touch: size.touch });
      const htmlLang = await pg.page.evaluate(() => document.documentElement.lang);
      out[size.tag] = { states, htmlLang, errors: pg.errors.filter(e => !/music|media|audio|aac|m4a|decode|live\/health|WebSocket/i.test(e)).slice(0, 6) };
      await pg.close();
      process.stdout.write('.');
    }
  } finally { await env.close(); }
  process.stdout.write('\n');
  return out;
}
