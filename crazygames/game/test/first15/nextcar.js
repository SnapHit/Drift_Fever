/* THE NEXT CAR, ON THE RESULTS (the author's word, 6 December 2026:
   "the player is always prompted to upgrade their car to the next
   available one as soon as they have enough points"). A stranger's
   address as it ships, on a phone upright. For each case the save is
   set (cars owned, the car driven, the coins), career track 1 is
   started and ended at once, and the results' way to the garage is
   read: it names the next car up the ladder (the cheapest not owned
   and dearer than the one driven) whenever the coins cover it, and
   otherwise what it named before (a cosmetic or a paint on a garage
   with nothing bought, else nothing). Then the line is pressed: the
   garage opens on Cars with that car picked and its BUY live.
   Known answer: on 13693e6 (main.js and screens.js before this), cases A, B, D and G fail; A
   names the tri-blade wheels, as the author met it.
   Cases H to J (8 December 2026): a race's results name the next car too,
   and the title's Garage tile says NEW CAR and opens on it; on c20c974 H
   and I fail.

   node game/test/first15/nextcar.js */
import * as R from '../feel/lib.js';

const Q = 'start=title&map=1&pads=2&park=2&first=2&cars=2&clean=2&controls=easy';
let fails = 0;
const say = (ok, text) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + text); return ok; };

const CASES = [
  { tag: 'A starter only, 2,600 coins', own: ['starter'], car: 'starter', coins: 2600, want: 'car:hatch' },
  { tag: 'B starter only, 6,000 coins (the next, not the dearest)', own: ['starter'], car: 'starter', coins: 6000, want: 'car:hatch' },
  { tag: 'C in the hatch, 3,000 coins', own: ['starter', 'hatch'], car: 'hatch', coins: 3000, want: null },
  { tag: 'D in the hatch, 6,000 coins', own: ['starter', 'hatch'], car: 'hatch', coins: 6000, want: 'car:tourer' },
  { tag: 'E starter only, 1,300 coins (no car yet: a cosmetic, as before)', own: ['starter'], car: 'starter', coins: 1300, want: /^(wheels|glow|smoke):/ },
  { tag: 'F in the drift build, 99,000 coins (no car above)', own: ['starter', 'driftbuild'], car: 'driftbuild', coins: 99000, want: null },
  { tag: 'G in the starter, the hatch skipped for the tourer, 3,000 coins', own: ['starter', 'tourer'], car: 'starter', coins: 3000, want: 'car:hatch' },
];

const env = await R.start();
try {
  const pg = await R.openPage(env, { width: 390, height: 844 }, Q, { touch: true }), page = pg.page;
  await page.waitForFunction(() => window.__loop && window.__loop.app.state === 'title', null, { timeout: 180000 });
  for (const c of CASES) {
    const r = await page.evaluate(c => {
      const L = window.__loop, S = L.save.state, base = JSON.parse(JSON.stringify(S.cars.starter));
      for (const id of Object.keys(S.cars)) if (!c.own.includes(id)) delete S.cars[id];
      for (const id of c.own) if (!S.cars[id]) S.cars[id] = { ...JSON.parse(JSON.stringify(base)), paint: id === 'starter' ? 'cyan' : 'amber' };
      S.car = c.car; S.coins = c.coins;
      L.startRun(L.careerSpec(0)); L.skipCountdown(); window.__clock = (window.__clock || 1000) + 20; window.__feel.frame(window.__clock);
      const res = L.finishNow();
      for (let i = 0; i < 3; i++) { window.__clock += 1000 / 60; window.__feel.frame(window.__clock); }
      const shop = res && res.shop, b = document.querySelector('#screens.on .shopgo');
      const out = { shop: shop ? shop.kind + ':' + shop.item : null, line: b ? b.innerText.replace(/\s+/g, ' ').trim() : null, coinsAfter: S.coins };
      if (b) {
        L.action('shop', b.dataset.arg);
        const g = L.garage(), act = document.querySelector('.garage .act .big');
        out.garage = { state: L.app.state, picked: g.picked, tab: g.tab, button: act ? { action: act.dataset.action, arg: act.dataset.arg, enabled: !act.disabled, text: act.innerText.replace(/\s+/g, ' ').trim() } : null };
      }
      L.action('title');
      return out;
    }, c);
    const ok = c.want instanceof RegExp ? !!r.shop && c.want.test(r.shop) : r.shop === c.want;
    say(ok, c.tag + ': the results name ' + (r.shop || 'nothing') + (r.line ? ' ("' + r.line + '")' : '') + ' (wanted ' + (c.want || 'nothing') + ')');
    if (c.want && typeof c.want === 'string' && c.want.startsWith('car:') && r.garage) {
      const id = c.want.slice(4), g = r.garage;
      say(g.state === 'garage' && g.tab === 'cars' && g.picked === id && !!g.button && g.button.action === 'buy-car' && g.button.arg === id && g.button.enabled, '   pressed: the garage on ' + g.tab + ' with ' + g.picked + ' picked, its button ' + JSON.stringify(g.button));
    }
  }
  /* 8 December 2026 (the author: he beat Kestrow with the coins for the hatch and saw no clear nudge): a race's results name the next car too, and the title's Garage tile says NEW CAR and opens on it. Known answer: c20c974, where neither does. */
  const more = await page.evaluate(() => {
    const L = window.__loop, S = L.save.state, base = JSON.parse(JSON.stringify(S.cars.starter));
    for (const id of Object.keys(S.cars)) if (id !== 'starter') delete S.cars[id];
    S.car = 'starter'; S.coins = 2600; S.career['0'] = S.career['0'] || { stars: 1, best: 500 };
    L.startRun(L.battleSpec('r1')); L.skipCountdown(); window.__clock = (window.__clock || 1000) + 20; window.__feel.frame(window.__clock);
    const res = L.finishNow();
    for (let i = 0; i < 3; i++) { window.__clock += 1000 / 60; window.__feel.frame(window.__clock); }
    const b = document.querySelector('#screens.on .shopgo');
    const race = { battle: !!(res && res.battle), tip: !!(res && res.tip), shop: res && res.shop ? res.shop.kind + ':' + res.shop.item : null, line: b ? b.innerText.replace(/\s+/g, ' ').trim() : null };
    L.action('title');
    const tile = () => { const g = document.querySelector('#screens.on [data-d="garage"]'); return g ? { action: g.dataset.action, arg: g.dataset.arg || null, text: g.innerText.replace(/\s+/g, ' ').trim(), mark: !!g.querySelector('.mark.buy') } : null; };
    S.coins = Math.max(S.coins, 2600); L.action('title'); const rich = tile();
    if (rich && rich.action === 'shop') L.action('shop', rich.arg);
    const g = L.garage(); const opened = { state: L.app.state, picked: g && g.picked, tab: g && g.tab };
    L.action('title'); S.coins = 100; L.action('title'); const poor = tile();
    return { race, rich, opened, poor };
  });
  say(more.race.battle && !more.race.tip && more.race.shop === 'car:hatch' && !!more.race.line, 'H a race with Kestrow, starter only, 2,600 coins: the results name ' + (more.race.shop || 'nothing') + (more.race.line ? ' ("' + more.race.line + '")' : ''));
  say(!!more.rich && more.rich.mark && more.rich.action === 'shop' && more.opened.state === 'garage' && more.opened.tab === 'cars' && more.opened.picked === 'hatch', 'I the title with the coins for the hatch: the Garage tile reads "' + (more.rich && more.rich.text) + '" and opens the garage on ' + more.opened.tab + ' with ' + more.opened.picked + ' picked');
  say(!!more.poor && !more.poor.mark && more.poor.action === 'garage', 'J the title with 100 coins: no NEW CAR ("' + (more.poor && more.poor.text) + '")');
  say(!pg.errors.length, 'no page errors ' + pg.errors.slice(0, 2).join(' | '));
  await pg.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
