/* EACH PLAYER'S OWN COLOUR (11 December 2026, by the author's word): in
   the park everyone drives the loaned drift build, so each car is painted
   by its seat in the room (live/ui.js LIVE_COLOURS, liveColour). The
   shipped game under wrangler dev with ?live=on, with Node players
   (bots.js) in the real room. Read off what is drawn: the player's own
   car's paint (scene.carPaint), each other car's paint (render/others.js
   slots), its map dot, its name tag's stripe and its row in the park's
   list.

   1  alone in the room the player's car is seat 1's amber, the loan's own
   2  two others join: each drawn in its seat's colour, all three apart,
      the same colour on the car, the map, the tag and the list (known
      answer: the bots send flame in their look, so a car drawn in the
      look's paint, as before this change, fails)
   3  a second page joining the same room sees itself and the first page
      as the first page sees them (the same colours on every phone)
   4  a seat let go is taken by the next to join, so no two cars in a
      room ever share a colour

   node game/test/live/colours.js   (from crazygames/, PLAYWRIGHT_BROWSERS_PATH set) */
import { startDev, checker } from './lib.js';
import { browser, livePage, runFor } from './page.js';
import { bot } from './bots.js';
import { LIVE_COLOURS, liveColour, cssColour } from '../../src/live/ui.js';

const C = checker('colours');
const PORT = 8833;
const dev = await startDev(PORT, { ROOMS_OPEN: 'true' });
const env = await browser();
const bots = [];
const add = b => { bots.push(b); return b.start(); };
const frames = (p, ms) => runFor(p.page, ms, null, true);
const hex = n => n == null ? null : cssColour(n);
/* everything the page draws for the other cars, and its own paint */
const read = page => page.evaluate(() => {
  const L = window.__loop, sc = window.__feel.scene, oth = sc.others();
  const me = sc.carPaint();
  const cars = L.live.U.list.map(o => { const s = oth.slots.get(o.id); const tag = [...document.querySelectorAll('.ltag')].find(e => e.textContent.startsWith(o.name)); return { id: o.id, name: o.name, drawn: s && s.model ? s.model.paintHex : null, map: o.colour, tag: tag ? tag.style.getPropertyValue('--lc') : null }; });
  return { me, id: L.live.client.id, state: L.live.state, cars };
});

try {
  const A = await livePage(env, dev.origin, { width: 1280, height: 720 }, 'live=on');
  await frames(A, 2500);
  let a = await read(A.page);
  console.log('\n1  alone');
  C.check('1 live, seat 1, own car amber (the loan\'s own)', a.state === 'live' && a.id === 1 && a.me === LIVE_COLOURS[0] && LIVE_COLOURS[0] === 0xffb81c, { id: a.id, me: hex(a.me) });

  console.log('\n2  two others join');
  add(bot(dev.origin, { name: 'Kira 1', page: A.page, look: [4, 3, 2, 1, 0], offset: { fwd: 14, side: 0 } }));
  add(bot(dev.origin, { name: 'Juss 2', page: A.page, look: [4, 3, 2, 1, 0], offset: { fwd: 18, side: 5 } }));
  await frames(A, 3500);
  a = await read(A.page);
  const want = c => cssColour(liveColour(c.id));
  C.check('2 two other cars, seats 2 and 3', a.cars.length === 2 && a.cars.map(c => c.id).sort().join() === '2,3', a.cars.map(c => c.id));
  for (const c of a.cars) C.check(`2 ${c.name}: drawn, map dot and tag all its seat's colour (${want(c)})`, hex(c.drawn) === want(c) && c.map === want(c) && c.tag === want(c), c);
  const all = [a.me, ...a.cars.map(c => c.drawn)];
  C.check('2 the three cars are three colours', new Set(all).size === 3, all.map(hex));
  C.check('2 known answer: no car is drawn in the look\'s paint (flame, 0xe8452c), as before this change', a.cars.every(c => c.drawn !== 0xe8452c), a.cars.map(c => hex(c.drawn)));
  await A.page.evaluate(() => window.__loop.parkList.open());
  await frames(A, 400);
  const rows = await A.page.evaluate(() => [...document.querySelectorAll('.lperson')].map(r => { const d = r.querySelector('.ldot'); return { text: r.textContent, dot: d ? d.style.getPropertyValue('--lc') : null }; }));
  C.check('2 the park\'s list shows each player with a dot of their colour', rows.length === 2 && rows.every(r => a.cars.some(c => r.text.includes(c.name) && r.dot === c.map)), rows);
  await A.page.evaluate(() => window.__loop.parkList.close());

  console.log('\n3  a second phone');
  const B = await livePage(env, dev.origin, { width: 844, height: 390 }, 'live=on');
  await frames(B, 3000); await frames(A, 1500); await frames(B, 1500);
  const b = await read(B.page);
  a = await read(A.page);
  C.check('3 the second page takes seat 4 and paints itself lime', b.state === 'live' && b.id === 4 && b.me === liveColour(4), { id: b.id, me: hex(b.me) });
  const aSeen = b.cars.find(c => c.id === a.id), bSeen = a.cars.find(c => c.id === b.id);
  C.check('3 the second page draws the first in the first\'s own colour', aSeen && aSeen.drawn === a.me, { aSeen, aMe: hex(a.me) });
  C.check('3 and the first draws the second in the second\'s own colour', bSeen && bSeen.drawn === b.me, { bSeen, bMe: hex(b.me) });

  console.log('\n4  a seat let go');
  const freed = bots[0].live.id;   /* whichever seat she had: two joining at once may take 2 and 3 either way round */
  bots[0].kill();
  await frames(A, 1500);
  add(bot(dev.origin, { name: 'Late 3', page: A.page, look: [4, 3, 2, 1, 0], offset: { fwd: 20, side: -5 } }));
  await frames(A, 3000);
  a = await read(A.page);
  const late = a.cars.find(c => c.name === 'Late 3');
  C.check('4 the next to join takes the seat let go and its colour', late && late.id === freed && late.drawn === liveColour(freed), { freed, late });
  const colours = [a.me, ...a.cars.map(c => c.drawn)];
  C.check('4 still no two cars share a colour', new Set(colours).size === colours.length, colours.map(hex));
} finally {
  for (const b of bots) b.kill();
  await env.browser.close();
  await dev.stop();
}
process.exit(C.done() ? 0 : 1);
