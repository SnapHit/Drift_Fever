/* THE PARK'S READOUT FITS ANY SCREEN (12 December 2026, after the author
   met "WIN STUNTS FOR COINS  THE CAREER ARCH STARTS THE RA..." running off
   his phone held upright). The shipped game, in the park, at 26 sizes
   from 320 to 1920 wide, both ways round, touch and not. In each of the
   readout's states, every line of it is read off the page: the idle
   purpose (LOOP.PARK.PURPOSE), each guided step's line, and a level won,
   and every letter must sit inside the screen (and its safe area) and
   inside the readout's own box.

   Known answer: the build before the fix (--before <commit>) puts the
   purpose past the right edge at 412x915, as he saw it.

   node game/test/park2/readoutfit.js [--before <commit>]   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { start as feelStart, openPage } from '../feel/lib.js';
import { SHIPPED } from '../live/page.js';

const ALL = [
  [320, 568], [360, 640], [360, 780], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932], [440, 956], [768, 1024], [820, 1180],
  [568, 320], [640, 360], [667, 375], [780, 360], [844, 390], [852, 393], [874, 292], [915, 412], [932, 430], [1024, 768],
  [800, 450], [1280, 720], [1366, 768], [1440, 900], [1920, 1080],
];
const SIZES = process.env.SIZES ? ALL.filter(([w, h]) => process.env.SIZES.split(',').includes(w + 'x' + h)) : ALL;
const env = await feelStart();
let fails = 0, looks = 0;
const bad = [];
try {
  for (const [w, h] of SIZES) {
    const touch = Math.min(w, h) < 500 || w < 900 && h > w;
    const p = await openPage(env, { width: w, height: h }, SHIPPED, { touch });
    const page = p.page;
    await page.waitForFunction(() => window.__loop && window.__loop.app && window.__loop.app.state === 'free', null, { timeout: 30000 });
    /* the states: idle purpose, each guided step, a level won */
    const states = await page.evaluate(async () => {
      const L = window.__loop, F = window.__feel, out = []; F.draw = false;   // it reads boxes, not pictures: 20 sizes in minutes, not half an hour
      const tick = async n => { for (let i = 0; i < n; i++) { window.__clock = (window.__clock || performance.now()) + 17; F.frame(window.__clock); await new Promise(r => setTimeout(r, 0)); } };
      const measure = name => {
        const box = document.querySelector('#park');
        if (!box || box.hidden || getComputedStyle(box).display === 'none') return { name, shown: false };
        const vw = innerWidth, vh = innerHeight, b = box.getBoundingClientRect();
        const over = [];
        const walk = n => {
          for (const c of n.childNodes) {
            if (c.nodeType === 3 && c.textContent.trim()) {
              const r = document.createRange(); r.selectNodeContents(c);
              for (const q of r.getClientRects()) {
                if (q.width < 1) continue;
                if (q.left < -0.5 || q.right > vw + 0.5 || q.top < -0.5 || q.bottom > vh + 0.5) over.push({ text: c.textContent.slice(0, 40), out: 'screen', l: Math.round(q.left), r: Math.round(q.right) });
                else if (q.left < b.left - 0.5 || q.right > b.right + 0.5) over.push({ text: c.textContent.slice(0, 40), out: 'box', l: Math.round(q.left), r: Math.round(q.right), bl: Math.round(b.left), br: Math.round(b.right) });
              }
            } else if (c.nodeType === 1 && getComputedStyle(c).display !== 'none') walk(c);
          }
        };
        walk(box);
        return { name, shown: true, text: box.textContent.replace(/\s+/g, ' ').trim().slice(0, 70), box: [Math.round(b.left), Math.round(b.right)], over };
      };
      /* the guided steps, then the purpose (guide done, no career run) */
      const st = L.save.state;
      for (let g = 0; g <= 3; g++) {
        st.park.course = g; L.startFree(); await tick(g === 0 ? 260 : 40);
        out.push(measure(g < 3 ? 'step ' + (g + 1) : 'purpose'));
      }
      /* a level won: the readout's pop (the long slide's bronze) */
      const hud = F.hud;
      if (hud.parkWon) { L.save.state.park.course = 9; L.startFree(); await tick(20); const I = await import('/src/i18n/index.js'); hud.parkWon({ id: 'slide', label: I.lang() === 'en' ? 'LONG SLIDE' : I.t('ch.slide.name').toUpperCase(), level: 'GOLD', coins: 300, seconds: 3 }); await tick(4); out.push(measure('won')); }   // in Chinese (LANG_QUERY=lang=zh) the challenge's own name
      return out;
    });
    for (const s of states) {
      looks++;
      if (s.shown && s.over.length) { fails++; bad.push({ size: w + 'x' + h, touch, ...s }); }
    }
    const purpose = states.find(s => s.name === 'purpose');
    console.log(`${w}x${h}${touch ? ' touch' : ''}: ` + states.map(s => s.name + (s.shown ? (s.over.length ? ' OVER' : ' ok') : ' -')).join(', ') + (purpose && purpose.shown ? '   box ' + purpose.box.join('-') : ''));
    await p.page.context().close();
  }
} finally { await env.browser.close(); env.server && env.server.close(); }
for (const b of bad.slice(0, 12)) console.log('  ', JSON.stringify(b).slice(0, 400));
console.log(fails ? `FAIL readoutfit: ${fails} of ${looks} readouts run past the screen or their box` : `PASS readoutfit: ${looks} readouts at ${SIZES.length} sizes, every letter inside the screen and its box`);
process.exit(fails ? 1 : 0);
