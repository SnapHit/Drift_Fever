/* INVITE A FRIEND (briefs/PARK-LIVE.md 6: "An INVITE row copies a link
   (for example ?live=ROOMCODE) that lands a friend in the same room if
   it has space. Room codes come from the Worker."). The shipped game
   under wrangler dev:
   1  in the park, live, the list's INVITE row gives a link to this
      origin with ?live= and the room's code (copied, or shown when the
      browser will not copy)
   2  a friend who opens it from the title's usual landing (a save that
      would open on the title) lands driving in the park, in that room
   3  known answer: a link with another room's code lands in that room,
      though room 0 has space, so the code is what steers it
   4  the room full: the friend lands in another room with space, live */
import { startDev, sleep, until, checker } from './lib.js';
import { browser, livePage, runFor, SHIPPED } from './page.js';
import { bot } from './bots.js';
import { roomCode } from '../../src/live/protocol.js';
import { openPage } from '../feel/lib.js';

const C = checker('invite');
const dev = await startDev(8881, { ROOMS_OPEN: 'true' });
const env = await browser();
const bots = [];
const state = p => p.page.evaluate(() => ({ app: window.__loop.app.state, live: window.__loop.live.state, code: window.__loop.live.code, count: window.__loop.live.count }));
/* a friend's page: the title's usual landing (start=title), with the link's ?live= */
const friend = q => openPage({ browser: env.browser, url: dev.origin + '/' }, { width: 844, height: 390 }, SHIPPED.replace('start=park', 'start=title') + '&' + q, { touch: true }).then(async p => { await p.page.evaluate(() => { window.__clock = performance.now(); }); return p; });
try {
  const a = await livePage(env, dev.origin, { width: 844, height: 390 }, 'live=on', { touch: true });
  await runFor(a.page, 3000);
  const sa = await state(a);
  C.check('setup: the first player live in room 0', sa.live === 'live' && sa.code === roomCode(0), sa);
  await a.page.evaluate(() => window.__loop.parkList.open());
  await runFor(a.page, 200);
  await a.page.evaluate(() => document.querySelector('.screen .linvite').click());
  await runFor(a.page, 800);
  const msg = await a.page.evaluate(() => (document.querySelector('.screen .lmsg') || {}).textContent || '');
  const link = await a.page.evaluate(() => window.__loop.live.invite());
  C.check('1 the invite link names this origin and the room code', link === dev.origin + '/?live=' + roomCode(0), link);
  C.check('1 the list says it was copied, or shows it', /copied/i.test(msg) || msg.includes('?live=' + roomCode(0)), msg);
  await a.page.evaluate(() => window.__loop.parkList.close());

  const b = await friend('live=' + roomCode(0));
  await runFor(b.page, 3000);
  const sb = await state(b);
  C.check('2 the friend lands driving in the park, in the same room', sb.app === 'free' && sb.live === 'live' && sb.code === roomCode(0) && sb.count === 2, sb);
  await b.close();

  const c = await friend('live=' + roomCode(3));
  await runFor(c.page, 3000);
  const sc = await state(c);
  C.check('3 known answer: another room\'s code lands in that room, though room 0 has space', sc.live === 'live' && sc.code === roomCode(3) && sc.count === 1, sc);
  await c.close();

  for (let i = 0; i < 10; i++) bots.push(bot(dev.origin, { name: 'Fill ' + (i + 10), at: { x: 600, z: 600 + i * 8 } }).start());
  await runFor(a.page, 3000);
  const full = await state(a);
  const d = await friend('live=' + roomCode(0));
  await runFor(d.page, 3000);
  const sd = await state(d);
  C.check('4 room 0 full (eleven): the friend lands live in another room', full.count === 11 && sd.live === 'live' && sd.code !== roomCode(0), { full, sd });
  await d.close();
  C.check('no page errors', a.errors.length === 0, a.errors.slice(0, 3));
} finally { for (const b of bots) b.stop(); await env.browser.close(); await dev.stop(); }
process.exit(C.done() ? 0 : 1);
