/* PARK 2 MEASURE 1, THE LAYOUT (briefs/PARK-2.md), in Node on the
   game's own ground (stuntPark(true), src/park/layout.js).

   1. The area inside the outer wall against main's park: at least
      twice.
   2. Every place reachable from the start: a flood over a half metre
      grid of every spot where the loan fits clear of every wall
      whichever way it points (its half diagonal and a quarter metre)
      must reach the points each place is driven at: the donut's rings,
      the eight's loops, both sides of every slalom cone, the wall's
      lane, both sides of both gates, the big loop's lane all the way
      round and the runway from its start to the trap and beyond.
   3. Nothing solid where a place is driven: no solid, and no other
      place's cone, inside the big loop's lane or the runway's, and the
      runway, the loop and the old places' reach do not overlap.
   4. The old places are where main has them (the start sees what it
      always saw), and the park without the switch is main's to the
      byte.
   Known answers: the big loop moved onto the eight's east pillar, and
   the speed trap's runway moved through the narrow gate, are each
   caught by 2 or 3.

   node game/test/park2/layout.js   writes review/park2/layout.json */
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import * as L from '../../src/park/layout.js';
import { LOOP } from '../../src/tune.js';
import { carBox } from '../../src/garage/roster.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
let fails = 0;
const say = (pass, msg) => { if (!pass) fails++; console.log((pass ? 'PASS ' : 'FAIL ') + msg); return pass; };
const K = LOOP.PARK;

function check(g, quiet) {
  const G = g.park, b = g.bounds, box = carBox('driftbuild'), need = Math.hypot(box.halfLength, box.halfWidth) + 0.25, cell = 0.5;
  const segs = []; for (const w of g.walls) for (let i = 0; i + 1 < w.points.length; i++) segs.push([w.points[i].x, w.points[i].z, w.points[i + 1].x, w.points[i + 1].z]);
  const gap = (x, z) => { let best = Infinity; for (const s of segs) { const dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < best) best = d; } return best; };
  const inside = (x, z) => G.solids.some(s => Math.hypot(x - s.x, z - s.z) < s.r) || L.wallGap(G.wall, x, z) < 0;
  const cols = Math.round((b.maxX - b.minX) / cell) + 1, rows = Math.round((b.maxZ - b.minZ) / cell) + 1, free = new Uint8Array(cols * rows), seen = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = b.minX + c * cell, z = b.minZ + r * cell; free[r * cols + c] = !inside(x, z) && gap(x, z) >= need ? 1 : 0; }
  const at = (x, z) => Math.round((z - b.minZ) / cell) * cols + Math.round((x - b.minX) / cell);
  const q = [at(g.start.x, g.start.z)]; seen[q[0]] = 1;
  while (q.length) { const k = q.pop(), c = k % cols, r = (k - c) / cols; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const cc = c + dc, rr = r + dr; if (cc < 0 || rr < 0 || cc >= cols || rr >= rows) continue; const j = rr * cols + cc; if (free[j] && !seen[j]) { seen[j] = 1; q.push(j); } } }
  const reach = (x, z) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && seen[at(x, z)] === 1;
  /* the points each place is driven at */
  const pts = {}, add = (k, x, z) => (pts[k] = pts[k] || []).push([x, z]);
  for (const r of G.donut.rings.slice(1)) for (let a = 0; a < 16; a++) add('donut', G.donut.x + Math.cos(a / 16 * 2 * Math.PI) * r, G.donut.z + Math.sin(a / 16 * 2 * Math.PI) * r);
  const er = Math.hypot(G.eight.b.x - G.eight.a.x, G.eight.b.z - G.eight.a.z) / 2;
  for (const p of [G.eight.a, G.eight.b]) for (let a = 0; a < 16; a++) add('eight', p.x + Math.cos(a / 16 * 2 * Math.PI) * er, p.z + Math.sin(a / 16 * 2 * Math.PI) * er);
  for (const x of G.slalom.x) for (const s of [-6, 6]) add('slalom', x, G.slalom.z + s);
  for (let k = 0; k <= 12; k++) { const a = G.wall.a0 + (G.wall.a1 - G.wall.a0) * k / 12, r = G.wall.r - G.wall.half - 4; add('wall', G.wall.x + Math.cos(a) * r, G.wall.z + Math.sin(a) * r); }
  for (const gt of G.gates) for (const s of [-14, 0, 14]) add('gate-' + gt.id, gt.x + (gt.along === 'x' ? s : 0), gt.z + (gt.along === 'z' ? s : 0));
  if (G.ring) for (let a = 0; a < 32; a++) for (const r of [G.ring.r + K.RING_IN + 2, (G.ring.r + G.ring.out) / 2, G.ring.out - 2]) add('ring', G.ring.x + Math.cos(a / 32 * 2 * Math.PI) * r, G.ring.z + Math.sin(a / 32 * 2 * Math.PI) * r);
  if (G.trap) for (let z = G.trap.from; z >= G.trap.z - 40; z -= 5) for (const s of [-G.trap.lane / 2 + 2, 0, G.trap.lane / 2 - 2]) add('trap', G.trap.x + s, z);
  const missed = {}; for (const k of Object.keys(pts)) missed[k] = pts[k].filter(p => !reach(p[0], p[1])).length;
  /* 3. nothing solid where the new places are driven */
  const clash = [];
  if (G.ring) {
    const R = G.ring;
    for (const s of G.solids) { if (s.place === 'ring') continue; const d = Math.hypot(s.x - R.x, s.z - R.z); if (d + s.r > R.r && d - s.r < R.out + need) clash.push('solid ' + s.id + ' in the big loop\'s lane'); }
    g.cones.forEach((c, i) => { if (i >= R.first && i < R.first + R.n) return; const d = Math.hypot(c.x - R.x, c.z - R.z); if (d > R.r && d < R.out + need) clash.push('cone ' + i + ' in the big loop\'s lane'); });
    for (const [name, x, z, reach2] of [['donut', G.donut.x, G.donut.z, G.donut.reach], ['eight-a', G.eight.a.x, G.eight.a.z, G.eight.reach], ['eight-b', G.eight.b.x, G.eight.b.z, G.eight.reach]]) if (Math.hypot(x - R.x, z - R.z) < R.out + reach2) clash.push('the big loop overlaps the ' + name + '\'s reach');
    if (L.wallGap(G.wall, R.x, R.z) < R.out + need) clash.push('the big loop meets the long wall');
    if (R.x - R.out - need < b.minX || R.x + R.out + need > b.maxX || R.z - R.out - need < b.minZ || R.z + R.out + need > b.maxZ) clash.push('the big loop meets the outer wall');
  }
  if (G.trap) {
    const T = G.trap, z0 = T.z - 40, z1 = T.from, x0 = T.x - T.lane / 2 - need, x1 = T.x + T.lane / 2 + need;
    for (const s of G.solids) if (s.x + s.r > x0 && s.x - s.r < x1 && s.z + s.r > z0 && s.z - s.r < z1) clash.push('solid ' + s.id + ' on the runway');
    g.cones.forEach((c, i) => { if (c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1) clash.push('cone ' + i + ' on the runway'); });
    if (x1 > b.maxX || x0 < b.minX || z1 + need > b.maxZ) clash.push('the runway meets the outer wall');
    if (G.ring && Math.abs(T.x - G.ring.x) < G.ring.out + T.lane && T.z - 40 < G.ring.z + G.ring.out) clash.push('the runway runs into the big loop');
    for (const [name, x, z, r2] of [['donut', G.donut.x, G.donut.z, G.donut.reach], ['eight-a', G.eight.a.x, G.eight.a.z, G.eight.reach], ['eight-b', G.eight.b.x, G.eight.b.z, G.eight.reach]]) if (x + r2 > x0 && x - r2 < x1 && z + r2 > z0 && z - r2 < z1) clash.push('the runway crosses the ' + name + '\'s reach');
  }
  return { missed, clash, cells: seen.reduce((a, v) => a + v, 0), free: free.reduce((a, v) => a + v, 0), points: Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, v.length])) };
}

const out = {};
const main = L.stuntPark(false), two = L.stuntPark(true);
const area = g => (g.bounds.maxX - g.bounds.minX) * (g.bounds.maxZ - g.bounds.minZ);
out.area = { main: area(main), two: area(two), ratio: +(area(two) / area(main)).toFixed(3), size: [two.bounds.maxX - two.bounds.minX, two.bounds.maxZ - two.bounds.minZ] };
say(out.area.ratio >= 2, '1. the area: ' + out.area.size.join(' by ') + ' m, ' + out.area.two + ' square metres against main\'s ' + out.area.main + ': x' + out.area.ratio);
const c = check(two);
out.two = c;
const miss = Object.entries(c.missed).filter(([, n]) => n > 0);
say(!miss.length, '2. every place reached from the start by a flood of where the loan fits (' + c.cells + ' of ' + c.free + ' free cells reached; points per place ' + JSON.stringify(c.points) + '): ' + (miss.length ? 'MISSED ' + JSON.stringify(miss) : 'none missed'));
say(c.cells === c.free, '2. nothing walled off: every free cell is reached (' + c.cells + ' of ' + c.free + ')');
say(!c.clash.length, '3. nothing solid where the new places are driven: ' + (c.clash.join('; ') || 'nothing'));
/* 4. the old places stand where PARK2.SPREAD puts them (since 7 December 2026, evening; until then where main's park has them), and no two places' centres within 150 m of each other */
const SP = L.PARK2.SPREAD, cen = { donut: two.park.donut, eight: { x: (two.park.eight.a.x + two.park.eight.b.x) / 2, z: two.park.eight.a.z }, wall: two.park.wall, slalom: { x: (two.park.slalom.x[0] + two.park.slalom.x[two.park.slalom.n - 1]) / 2, z: two.park.slalom.z }, 'gate-b': two.park.gates[1], ring: two.park.ring, trap: two.park.trap };
const keep = two.park.donut.x === SP.DONUT.x && two.park.donut.z === SP.DONUT.z && two.park.eight.a.x === SP.EIGHT.a.x && two.park.wall.x === SP.WALL.x && two.park.slalom.z === SP.SLALOM.z && two.park.gates[0].z === SP.GATES[0].z && JSON.stringify(two.start) === JSON.stringify(SP.START);
say(keep, '4. the places and the start stand where PARK2.SPREAD puts them');
const near = []; let least = Infinity;
const ids = Object.keys(cen); for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const d = Math.hypot(cen[ids[i]].x - cen[ids[j]].x, cen[ids[i]].z - cen[ids[j]].z); least = Math.min(least, d); if (d < 150) near.push(ids[i] + '-' + ids[j] + ' ' + Math.round(d)); }
say(!near.length, '4. no two places within 150 m of each other (closest ' + Math.round(least) + ' m): ' + (near.join(', ') || 'none'));
let same = null;
try {
  const src = execSync('git show origin/main:crazygames/game/src/park/layout.js', { cwd: root }).toString(), tmp = path.join(fs.mkdtempSync('/tmp/park2-'), 'layout.mjs');
  fs.writeFileSync(tmp, src); const M = await import(tmp);
  same = JSON.stringify(M.stuntPark()) === JSON.stringify(L.stuntPark());
} catch (e) { same = 'could not read origin/main: ' + e.message; }
out.mainSame = same;
say(same === true, '4. without the switch the park is main\'s to the byte (origin/main\'s layout.js against this one): ' + same);

/* known answers: a place moved inside a solid */
const R0 = { ...L.PARK2.RING }, T0 = { ...L.PARK2.TRAP };
Object.assign(L.PARK2.RING, { x: L.PARK2.SPREAD.EIGHT.b.x + 37, z: L.PARK2.SPREAD.EIGHT.b.z });   // the east pillar then stands in the loop's lane
const k1 = check(L.stuntPark(true));
Object.assign(L.PARK2.RING, R0);
const GB = L.PARK2.SPREAD.GATES[1];
Object.assign(L.PARK2.TRAP, { x: GB.x + 2, z: GB.z - 60, from: GB.z + 50 });   // up through the narrow gate's piers
const k2 = check(L.stuntPark(true));
Object.assign(L.PARK2.TRAP, T0);
out.known = { ringOnEight: { clash: k1.clash, missed: k1.missed }, trapThroughNarrow: { clash: k2.clash, missed: k2.missed } };
const caught = k => k.clash.length > 0 || Object.values(k.missed).some(n => n > 0);
say(caught(k1), 'known answer: the big loop moved so the eight\'s east pillar stands in its lane is caught: ' + (k1.clash.slice(0, 3).join('; ') || JSON.stringify(k1.missed)));
say(caught(k2), 'known answer: the runway moved through the narrow gate\'s pier is caught: ' + (k2.clash.slice(0, 3).join('; ') || JSON.stringify(k2.missed)));
fs.mkdirSync(path.join(root, 'review', 'park2'), { recursive: true });
fs.writeFileSync(path.join(root, 'review', 'park2', 'layout.json'), JSON.stringify(out, null, 1));
console.log(fails ? fails + ' failed' : 'all passed');
process.exit(fails ? 1 : 0);
