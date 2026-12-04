/* MEASURE 1, PLAY FIRST (briefs/NEW-PLAYER.md priority 1). From an
   empty profile, by real touches at 390x844 (a phone) and real keys at
   1280x720 (a desktop), with the game's own frame loop running:
   - the first frame after boot is the stunt park with the car lent for
     it (the drift build, amber, tri-blades, violet glow, every upgrade),
     with no click, and no title is drawn on the way;
   - the player drives it (a steer and a slide, by the touch buttons or
     the arrows and SPACE), then leaves by the exit button: the title
     says the car was a loan, CAREER start here is the main button;
   - the save then holds no loan: the starter alone, chosen, in its own
     paint, nothing bought;
   - the page opened again (a returning player: the save has the park
     in it now) opens on the title.
   Known answer: main (from git) with the same address opens on the title.

   node game/test/newplay/start.js [--query start=park] [--no-known]   writes review/newplay/start.json */
import path from 'node:path';
import * as N from './lib.js';

const args = process.argv.slice(2), arg = (k, d) => args.includes(k) ? args[args.indexOf(k) + 1] : d;
const QUERY = arg('--query', 'start=park&clean=1');   // the round as it was measured: since 4 December 2026 (src/newplay.js CLEAN) a save that has only driven the park lands in it again, measured by clean/return.js; the known answer wants MAIN_REF from before the round (a18193f~1)
const SIZES = { phone: { vp: N.PHONE, touch: true }, desktop: { vp: N.DESKTOP, touch: false } };

/* looked at every 10 ms until the game is ready, and once as it is */
const WATCH = `(function () {
  const seen = window.__boot = { title: 0, looks: 0, first: null };
  const look = () => {
    seen.looks++;
    if (document.querySelector('#screens.on .screen.title') && window.__ready !== true) seen.title++;
    if (window.__ready === true && !seen.first) {
      const L = window.__loop;
      seen.first = { state: L.app.state, car: L.carShown ? L.carShown() : null, loan: !!(L.loan && L.loan()), title: !!document.querySelector('#screens.on .screen.title'), hud: !document.getElementById('hud').classList.contains('hidden') };
      clearInterval(id);
    }
  };
  const id = setInterval(look, 10);
})();`;

async function run(sideName, opts) {
  const srv = await N.server(sideName), out = {};
  try {
    for (const [size, S] of Object.entries(SIZES)) {
      const b = await N.browser();
      try {
        const ctx = await N.context(b, S.vp, S.touch), page = await ctx.newPage(), errors = [];
        page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
        await page.addInitScript(WATCH);
        const url = srv.url + '?renderer=webgl2&' + QUERY;
        await page.goto(url, { waitUntil: 'load', timeout: 120000 });
        await N.until(page, () => window.__boot && window.__boot.first, 120000);
        const boot = await page.evaluate(() => window.__boot);
        const r = { boot, errors };
        out[size] = r;
        await N.sleep(1500);
        await page.screenshot({ path: path.join(N.dir, 'start-' + size + '-' + sideName + (/^start=park(&clean=1)?$/.test(QUERY) ? '' : '-all') + '-first.png') });
        if (opts.known) { await ctx.close(); continue; }
        /* drive it: a steer, then a slide (steer with DRIFT), then let go, by real input */
        if (S.touch) {
          const right = await N.touchAt(page, '#touch [data-b="right"]'), hb = await N.touchAt(page, '#touch [data-b="hb"]');
          const pads = !right ? await N.touchAt(page, '#pads .go') : null;   // the pedals (?pads=2): GO held, then the slider
          if (right) { await N.touchHold(page, right.x, right.y, 900); await Promise.all([N.touchHold(page, right.x, right.y, 1200, null, 1), N.sleep(150).then(() => N.touchHold(page, hb.x, hb.y, 800, null, 2))]); }
          else if (pads) { const sl = await N.touchAt(page, '#pads .slider'); await Promise.all([N.touchHold(page, pads.x, pads.y, 2600, null, 1), N.sleep(300).then(() => N.touchHold(page, sl.x, sl.y, 1500, [[sl.x + 40, sl.y, 60]], 2))]); }
        } else {
          await page.keyboard.down('ArrowRight'); await N.sleep(900);
          await page.keyboard.down('Space'); await N.sleep(800); await page.keyboard.up('Space'); await N.sleep(400);
          await page.keyboard.up('ArrowRight');
        }
        await N.sleep(800);
        r.driven = await page.evaluate(() => { const c = window.__feel.world.car; return { speed: +c.speed.toFixed(2), x: +c.x.toFixed(1), z: +c.z.toFixed(1), state: window.__loop.app.state, slid: window.__feel.scoring.state.total }; });
        r.saveIn = await N.saveOf(page);
        /* leave the park by the exit button, a finger or a mouse as the device has */
        const ex = await N.touchAt(page, '#exit');
        if (S.touch) await page.touchscreen.tap(ex.x, ex.y); else await page.mouse.click(ex.x, ex.y);
        await N.until(page, () => window.__loop.app.state === 'title' && !!document.querySelector('#screens.on .screen.title'), 30000);
        await N.sleep(800);
        r.title = await page.evaluate(() => { const t = document.querySelector('#screens.on .screen.title'); const p = t && t.querySelector('.menu .primary'); const l = t && t.querySelector('p.loan'); return { state: window.__loop.app.state, primary: p ? p.dataset.action + ': ' + p.textContent.trim().replace(/\s+/g, ' ') : null, loanLine: l ? l.textContent.trim() : null, car: window.__loop.carShown(), loan: !!window.__loop.loan() }; });
        await page.screenshot({ path: path.join(N.dir, 'start-' + size + '-' + sideName + (/^start=park(&clean=1)?$/.test(QUERY) ? '' : '-all') + '-title.png') });
        r.saveAfter = await N.saveOf(page);
        /* a returning player: the same profile, the page opened again */
        await page.evaluate(() => { window.__boot = null; });
        await page.reload({ waitUntil: 'load' });
        await N.until(page, () => window.__boot && window.__boot.first, 120000);
        r.again = (await page.evaluate(() => window.__boot)).first;
        r.errors = errors;
        await ctx.close();
      } finally { await b.close(); }
    }
  } finally { srv.close(); }
  return out;
}

const branch = await run('branch', {});
const CAR = { id: 'driftbuild', paint: 'amber', wheels: 'blades', glow: 'violet' };
const isLoan = c => !!c && c.id === CAR.id && c.paint === CAR.paint && c.look && c.look.wheels === CAR.wheels && c.look.glow === CAR.glow && c.up && c.up.power === 3 && c.up.grip === 3 && c.up.steer === 3;
const noLoan = s => !!s && Object.keys(s.cars).join() === 'starter' && s.car === 'starter' && s.cars.starter.paint === 'cyan' && ['power', 'grip', 'steer'].every(k => !s.cars.starter.up[k]) && ['wheels', 'glow', 'smoke'].every(k => !s.cars.starter.own[k].length);
for (const [size, r] of Object.entries(branch)) {
  const f = r.boot.first;
  N.say(f.state === 'free' && isLoan(f.car) && f.loan && !f.title, size + ': the first frame after boot is the park with the loan car, no click (state ' + f.state + ', car ' + JSON.stringify(f.car) + ')');
  N.say(r.boot.title === 0, size + ': no title drawn on the way (' + r.boot.title + ' of ' + r.boot.looks + ' looks)');
  N.say(r.driven.state === 'free' && r.driven.speed > 3, size + ': driven by real ' + (SIZES[size].touch ? 'touches' : 'keys') + ' (speed ' + r.driven.speed + ' m/s, at ' + r.driven.x + ', ' + r.driven.z + ')');
  N.say(noLoan(r.saveIn), size + ': in the park the save holds no loan (' + JSON.stringify(r.saveIn && r.saveIn.cars) + ')');
  N.say(r.title.state === 'title' && /^first: CAREER/.test(r.title.primary || '') && !!r.title.loanLine && !r.title.loan && r.title.car.id === 'starter', size + ': leaving shows the title, the loan line and CAREER start here first (' + r.title.primary + '; "' + r.title.loanLine + '"; backdrop ' + r.title.car.id + ')');
  N.say(noLoan(r.saveAfter), size + ': the save after leaving holds no loan (cars ' + Object.keys(r.saveAfter.cars).join() + ', chosen ' + r.saveAfter.car + ', coins ' + r.saveAfter.coins + ', park ' + JSON.stringify(r.saveAfter.park) + ')');
  N.say(r.again.state === 'title' && r.again.title && !r.again.loan, size + ': a returning save opens on the title (state ' + r.again.state + ')');
  N.say(r.errors.length === 0, size + ': no page errors (' + (r.errors.join(' | ') || 'none') + ')');
}
let main = null;
if (!args.includes('--no-known')) {
  main = await run('main', { known: true });
  const m = main.phone.boot.first, d = main.desktop.boot.first;
  N.say(m.state === 'title' && d.state === 'title', 'known answer: main (' + N.mainCommit() + ') with ?' + QUERY + ' opens on the title (' + m.state + ', ' + d.state + '): ' + (m.state === 'title' && d.state === 'title' ? 'CAUGHT' : 'MISSED'));
}
N.writeJson(path.join(N.dir, /^start=park(&clean=1)?$/.test(QUERY) ? 'start.json' : 'start-all.json'), { query: QUERY, main: main ? N.mainCommit() : null, branch, mainSide: main });
console.log(N.failed() ? N.failed() + ' failed' : 'all passed');
process.exit(N.failed() ? 1 : 0);
