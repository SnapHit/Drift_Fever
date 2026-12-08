/* WHICH CONDENSED FACE A BROWSER GIVES THE MENUS' HEADINGS (briefs/MENUS.md,
   "measure what each platform actually renders"). The headings ask for a
   stack of the systems' own condensed faces (index.html .screen --cond),
   since no font may be fetched. In this browser, for each face in the
   stack: is it there (its letters measure differently from both a serif
   and a monospace fallback), and the first one there is the one drawn;
   then how narrow a heading is against the same words in the rows' face.
   Known answer: a made-up face is reported as not there.
   Only this machine's browser can be measured here: the faces on a
   phone, a Mac, Windows or a Chromebook are listed in the report from
   what each system ships, not measured.

   node game/test/menus/fonts.js   writes review/menus/fonts.json */
import path from 'node:path';
import fs from 'node:fs';
import * as R from '../feel/lib.js';

const env = await R.start();
let fails = 0;
const say = (ok, t) => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + t); };
try {
  const pg = await R.openPage(env, { width: 1280, height: 720 }, 'start=title');
  const out = await pg.page.evaluate(() => {
    window.__loop.action('career');
    const h = document.querySelector('#screens .screen h2'), cs = getComputedStyle(h);
    const stack = cs.fontFamily.split(',').map(f => f.trim().replace(/^["']|["']$/g, ''));
    const c = document.createElement('canvas').getContext('2d'), words = 'CAREER LEGEND GARAGE 0123';
    const w = f => { c.font = '800 30px ' + f; return c.measureText(words).width; };
    const serif = w('serif'), mono = w('monospace');
    const there = f => /^(serif|sans-serif|monospace|system-ui)$/.test(f) ? true : (() => { const a = w('"' + f + '", serif'), b = w('"' + f + '", monospace'); return Math.abs(a - serif) > 0.5 || Math.abs(b - mono) > 0.5; })();
    const faces = stack.map(f => ({ face: f, there: there(f) }));
    const used = (faces.find(f => f.there) || {}).face || null;
    const row = getComputedStyle(document.querySelector('#screens .mi')).fontFamily;
    const hw = (() => { c.font = '800 30px ' + cs.fontFamily; return c.measureText(words).width; })(), rw = (() => { c.font = '800 30px ' + row; return c.measureText(words).width; })();
    return { stack, faces, used, headingWidth: Math.round(hw), rowFaceWidth: Math.round(rw), narrow: +(hw / rw).toFixed(3), madeUp: there('No Such Face Condensed 7') };
  });
  console.log(out.faces.map(f => (f.there ? '  there   ' : '  absent  ') + f.face).join('\n'));
  say(!!out.used, 'the headings are drawn in ' + out.used + ', ' + Math.round(out.narrow * 100) + ' per cent of the width of the same words in the rows\' face');
  say(out.madeUp === false, 'known answer: a made-up face is not there (' + out.madeUp + ')');
  const dir = path.join(R.root, 'review', 'menus'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'fonts.json'), JSON.stringify(out, null, 1));
  await pg.close();
} finally { await env.close(); }
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exit(fails ? 1 : 0);
