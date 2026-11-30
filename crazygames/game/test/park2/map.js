/* PARK 2 MEASURE 4, THE MAP SHOWS THE WHOLE NEW PARK (briefs/PARK-2.md).
   With ?park=2 on the slider and pedals, in the park at 390x844,
   844x390, 800x450 and 1280x720: the map is there, the park's four
   corners, the big loop's pillar and every cone of it, the trap's piers
   and the runway's ends all fall inside the map's box on the page (the
   map's own toPage), and the map's picture has the loop's cones and the
   runway drawn where they are (read back from a screenshot: bright
   pixels within 3 px of each). That the map covers no control or HUD
   text is game/test/newplay/map.js, run with --query "park=2&pads=2".
   Known answer: the map fitted to main's park (its bounds put back in
   the page) leaves the big loop and the trap off the map, caught.

   node game/test/park2/map.js   writes review/park2/map.json and shots/map-<size>.png */
import path from 'node:path';
import * as R from '../feel/lib.js';
import * as P from './lib.js';

const SIZES = [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 800, height: 450 }, { width: 1280, height: 720 }];
const env = await R.start(), out = { sizes: {} };
const LOOK = `(known) => {
  const L = window.__loop, A = L.app, g = A.ground, m = L.map, b = g.bounds, G = g.park;
  if (known) { b.minX = -150; b.maxX = 150; b.minZ = -100; b.maxZ = 100; m.setGround(g); }
  window.__clock += 1000 / 60; window.__feel.frame(window.__clock);
  const el = document.getElementById('map'); if (!el || el.hidden) return { shown: false };
  const r = el.getBoundingClientRect(), inside = p => p && p.x >= r.left - 0.5 && p.x <= r.right + 0.5 && p.y >= r.top - 0.5 && p.y <= r.bottom + 0.5;
  const pts = { corners: [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]], ring: [[G.ring.x, G.ring.z]].concat(g.cones.slice(G.ring.first, G.ring.first + G.ring.n).map(c => [c.x, c.z])), trap: G.trap.piers.map(p => [p.x, p.z]).concat([[G.trap.x, G.trap.from], [G.trap.x, G.trap.z - 20]]) };
  const res = {}; for (const k of Object.keys(pts)) res[k] = pts[k].map(p => m.toPage(p[0], p[1])).filter(q => !inside(q)).length;
  return { shown: true, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, outside: res, page: { ring: g.cones.slice(G.ring.first, G.ring.first + G.ring.n).map(c => m.toPage(c.x, c.z)), runway: [0.25, 0.5, 0.75].map(t => m.toPage(G.trap.x, G.trap.from + (G.trap.z - 20 - G.trap.from) * t)) } };
}`;
for (const vp of SIZES) {
  const pg = await R.openPage(env, vp, 'first=2&pads=2&map=1&start=park&park=2&preset=dusk', { touch: true });
  await pg.page.evaluate(() => { window.__feel.draw = true; if (window.__clock === undefined) window.__clock = 1000; const t = document.getElementById('parktip'); if (t) t.hidden = true; });   // the first visit's tip reads over the map on a phone, by design: the map's picture is taken as it is once the tip has gone
  const r = await pg.page.evaluate(new Function('return (' + LOOK + ')(false)'));
  const tag = vp.width + 'x' + vp.height;
  let drawn = null;
  if (r.shown) {
    const shot = await pg.page.screenshot({ path: path.join(P.shots2, 'map-' + tag + '.png'), clip: { x: r.rect.x, y: r.rect.y, width: r.rect.w, height: r.rect.h }, timeout: 120000 });
    /* bright pixels near each cone of the loop and along the runway, read back from the picture of the map */
    drawn = await pg.page.evaluate(async ([b64, rect, page]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, k = c.width / rect.w;
      const lit = q => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const px = Math.round((q.x - rect.x) * k) + dx, py = Math.round((q.y - rect.y) * k) + dy; if (px < 0 || py < 0 || px >= c.width || py >= c.height) continue; const i = (py * c.width + px) * 4; if (d[i] + d[i + 1] + d[i + 2] > 330) return true; } return false; };
      return { ring: page.ring.filter(lit).length, of: page.ring.length, runway: page.runway.filter(lit).length };
    }, [shot.toString('base64'), r.rect, r.page]);
  }
  const k = await pg.page.evaluate(new Function('return (' + LOOK + ')(true)'));
  out.sizes[tag] = { r: { shown: r.shown, outside: r.outside, rect: r.rect }, drawn, known: k.outside };
  P.say(r.shown && Object.values(r.outside).every(n => n === 0), tag + ': the map shows the whole park: its corners, the big loop and every cone, the trap and the runway inside the map (outside: ' + JSON.stringify(r.outside) + ')');
  P.say(drawn && drawn.ring === drawn.of && drawn.runway === 3, tag + ': read back from the picture, the loop\'s cones drawn ' + (drawn && drawn.ring) + ' of ' + (drawn && drawn.of) + ', the runway at 3 of 3 points: ' + (drawn && drawn.runway));
  P.say(k.outside && (k.outside.ring > 0 || k.outside.trap > 0), tag + ' known answer: fitted to main\'s park the loop or the trap falls off the map (' + JSON.stringify(k.outside) + '): ' + ((k.outside && (k.outside.ring > 0 || k.outside.trap > 0)) ? 'CAUGHT' : 'MISSED'));
  P.say(!pg.errors.length, tag + ': no page errors ' + (pg.errors[0] || ''));
  await pg.close();
}
await env.close();
P.writeJson('map.json', out);
console.log(P.failed() ? P.failed() + ' failed' : 'all passed');
process.exit(P.failed() ? 1 : 0);
