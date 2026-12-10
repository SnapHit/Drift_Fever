/* PARK 2 MEASURE 1, EACH CHALLENGE IN THE LOAN (briefs/PARK-2.md). The
   playground's scripted hands (game/test/park/hands.js: throttle always
   on, no brake pedal, steering hard left, straight or hard right, and
   the one DRIFT / BRAKE button, each of which a thumb on the slider and
   the pedals can give) drive a line for each challenge through the real
   game with ?park=2, from the park's own start, in the loan as a new
   player lands in it (NEWPLAY.LOAN, faster, startFree({ loan: true })):
   the game's judge counting, the game's save paying. Bronze is asked of
   the loan, gold where it can be.

   The two new counts are made again from the recorded positions by
   other means (count2.js), as the eight old ones are (park/count.js).

   Known answers, each of which can fail:
     - a cone of the big loop knocked starts its count again;
     - out of the loop's lane (the line drawn inside its cones)
       counts nothing;
     - the trap's speed made again from the positions agrees, and a
       crossing outside the piers is not a crossing.

   node game/test/park2/challenges.js <part>    part: ring trap old slalom gate known
   (old: the donut, the eight, the wall, the slide and the chain, the tour)
   writes review/park2/challenge-<part>.json */
import * as P from './lib.js';
import * as N from '../park/count.js';
import * as N2 from './count2.js';
import { TUNE, LOOP } from '../../src/tune.js';
import { carBox } from '../../src/garage/roster.js';
import { challengesOf } from '../../src/park/challenges.js';

const part = process.argv[2] || 'ring';
const S = TUNE.SCORING, K = LOOP.PARK, T = K.TARGETS;
const IDS = challengesOf(true).map(c => c.id), col = id => N.JUDGE + IDS.indexOf(id);
const env = await P.start(), out = { part, drives: [], reach: {} };
const pg = await P.parkPage2(env, P.LANDSCAPE, 'fx=none&first=2');
const page = pg.page;
const levelOf = (id, v) => T[id].filter(t => v >= t).length;
const box = (() => { const b = carBox('driftbuild'); return { hl: b.halfLength, hw: b.halfWidth }; })();

function again(d, g) {
  const C = N.chains(d.rec, S);
  const gates = N.gatePasses(d.rec, g, C, K.GATE_ANGLE, K.GATE_CLEAN).filter(p => p.counts), banked = N.chainPoints(d.rec, g, C, S, box), traps = N2.trapPasses(d.rec, g);
  return { tour: N2.tour2(d.rec, g, C, K, box), donut: N.donuts(d.rec, g, C, K.GRACE), eight: N.eights(d.rec, g, C), slalom: N.slalom(d.rec, g, C, K.SLALOM_REACH, K.SLALOM_AWAY, K.SLALOM_BESIDE), wall: N.wallRide(d.rec, g, C, K.WALL_NEAR, K.WALL_GRACE, box), gate: gates.length ? Math.max(...gates.map(p => p.kmh)) : 0, slide: N.longSlide(d.rec, C), chain: banked.length ? Math.max(...banked) : 0, ring: N2.ring(d.rec, g, C, K), trap: traps.length ? Math.max(...traps.map(p => p.kmh)) : 0 };
}
const close = (id, a, b) => ['donut', 'eight', 'slalom', 'ring', 'tour'].includes(id) ? a === b : ['gate', 'trap'].includes(id) ? Math.abs(a - b) <= 1.5 : Math.abs(a - b) <= Math.max(1.5, 0.03 * Math.max(a, b));
let ground = null;
/* one drive in the loan */
async function go(id, label, o, check = true) {
  await page.evaluate(() => { const L = window.__loop; L.action('title'); L.startFree({ loan: true }); });
  const d = await P.drive(page, Object.assign({ keep: true }, o));
  if (!ground) ground = await P.groundOf(page);
  const car = await page.evaluate(() => window.__loop.carShown());
  const re = again(d, ground), judge = d.best[id], lv = levelOf(id, judge);
  const agree = re[id] === undefined || close(id, judge, re[id]);
  const row = { id, label, car: car.id, up: car.up, line: o.line, args: o.args || [], seconds: d.seconds, judge: +judge.toFixed(1), again: re[id] === undefined ? null : +re[id].toFixed(1), agree, level: lv, guard: d.guard, hits: d.hits, hardHits: d.hardHits, cones: d.cones, paid: d.coins, steps: d.rec.length, all: Object.fromEntries(Object.entries(d.best).map(([k, v]) => [k, +v.toFixed(1)])) };
  out.drives.push(row);
  console.log('  ' + label + ' (the loan, ' + car.id + ', ' + d.seconds + ' s): the judge counts ' + row.judge + ', made again ' + row.again + '; level ' + lv + ' of 3; ' + d.hits + ' wall contacts, ' + d.hardHits + ' hard, ' + d.cones + ' cones, ' + d.guard + ' inputs a phone could not make');
  if (check) {
    P.say(car.id === 'driftbuild', id + ', ' + label + ': driven in the loan (' + car.id + ')');
    P.say(agree, id + ', ' + label + ': the judge (' + row.judge + ') and the count made again (' + row.again + ') agree');
    P.say(d.guard === 0, id + ', ' + label + ': every input was a phone\'s: ' + d.guard + ' were not' + (o.meddle ? ' (on the run, the slider held at most 0.6 of the way off centre)' : ''));
  }
  return { d, row, re };
}
function reached(id, rows) {
  const r = {};
  ['bronze', 'silver', 'gold'].forEach((name, i) => { const hit = rows.filter(x => x.level > i); r[name] = hit.length ? { reached: true, target: T[id][i], by: hit[0].label, value: hit[0].judge } : { reached: false, target: T[id][i] }; });
  out.reach[id] = r;
  P.say(r.bronze.reached, id + ' bronze (' + T[id][0] + ') in the loan: ' + (r.bronze.reached ? r.bronze.value : 'NOT REACHED'));
  console.log('  ' + id + ' silver (' + T[id][1] + '): ' + (r.silver.reached ? r.silver.value : 'not reached') + '; gold (' + T[id][2] + '): ' + (r.gold.reached ? r.gold.value : 'not reached'));
}

if (part === 'ring') {
  const rows = [];
  for (const [laps, rr] of [[3, null], [3, 40], [3, 37]]) { const a = await go('ring', laps + ' laps round the loop at ' + (rr || 'the lane\'s middle') + ' m', { line: 'ring', args: [laps, rr], seconds: 120 }); rows.push(a.row); if (a.row.level >= 3) break; }
  reached('ring', rows);
} else if (part === 'trap') {
  /* on the run itself the thumb holds the slider a little off centre toward the trap, as a thumb holds a straight (at most 0.6 of the way: at 220 km/h a fifth of the slider turns the car 2.5 degrees a second; the hands' own full lock or nothing cuts the drive at every correction): a phone's input on the slider */
  const run = `const T = window.__loop.app.ground.park.trap, c = world.car; if (mem.done) return; if (c.z < T.z - 4) { mem.done = true; return; } if (c.z > T.z && c.x > -35 && c.z < 92) { const ax = -40, az = 88, bx = T.x + 4, bz = T.z, l = Math.hypot(bx - ax, bz - az), tx = bx + (bx - ax) / l * 40, tz = bz + (bz - az) / l * 40, fx = -Math.sin(c.yaw), fz = -Math.cos(c.yaw), lx = -Math.cos(c.yaw), lz = Math.sin(c.yaw), dx = tx - c.x, dz = tz - c.z, e = -Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * 180 / Math.PI; if (Math.abs(e) < 45) { out.steer = Math.max(-0.6, Math.min(0.6, Math.round(e / 8 * 1000) / 1000)); out.handbrake = 0; out.throttle = 1; } }`;
  const rows = [(await go('trap', 'a 330 m diagonal from south west of the start, flat out', { line: 'trap', args: [{ diag: true }], seconds: 60, tail: 1, meddle: run })).row];
  reached('trap', rows);
} else if (part === 'old') {
  /* the playground's eight in the new park, in the loan: its lines start from the same start and the places stand where they stood */
  const plan = [
    ['donut', 'round the pillar eleven times', { line: 'donut', args: [11], seconds: 100 }],
    ['eight', 'nine loops of the eight', { line: 'eight', args: [9], seconds: 110 }],

    ['wall', 'five laps round the inside of the curve', { line: 'wall', args: [5.2], seconds: 130 }],

    ['slide', 'eleven turns on the open floor', { line: 'open', args: [11], seconds: 110, tail: 3 }],
    ['tour', 'one chain round the old places and on into the big loop', { line: 'tour2', seconds: 90 }],
  ];
  for (const [id, label, o] of plan) { const a = await go(id, label, o); reached(id, [a.row]); if (id === 'slide') { const row = Object.assign({}, a.row, { id: 'chain', judge: a.row.all.chain, level: levelOf('chain', a.row.all.chain) }); out.drives.push(row); reached('chain', [row]); } }
} else if (part === 'slalom' || part === 'gate') {
  /* the slalom and the gate, as the playground searched them: the weave's width and lead, and the gate's run and flick, until the level is reached */
  if (part === 'slalom') { const rows = []; for (const [amp, lag] of [[5.5, 4], [4, 4], [6.5, 0], [6.5, 12], [5.5, 8], [6.5, 4], [4, 0], [4, 8]]) { const a = await go('slalom', 'the weave ' + amp + ' m wide, drawn ' + lag + ' m early', { line: 'slalom', args: [amp, lag], seconds: 45, hands: { cones: true } }); rows.push(a.row); if (a.row.level >= 3) break; } reached('slalom', rows); }
  if (part === 'gate') { const rows = []; for (const [long, o] of [[false, { off: -2, lead: 10, dir: 1 }], [false, { off: 2, lead: 12, dir: -1 }], [true, { off: -3, lead: 16, dir: -1 }], [true, { off: 0, lead: 16, dir: -1 }], [true, { off: 2, lead: 22, dir: -1 }], [true, { off: -3, lead: 22, dir: -1 }], [true, { off: 1, lead: 19, dir: -1 }], [true, { off: 0, lead: 13, dir: -1 }]]) { const a = await go('gate', (long ? 'round and back south through the first gate' : 'north through the first gate from the start') + ', a flick ' + o.lead + ' m before, ' + o.off + ' m off its centre', { line: 'gate', args: [long, o], seconds: long ? 26 : 14, tail: 0.5 }); rows.push(a.row); if (a.row.level >= 3) break; } reached('gate', rows); }
} else if (part === 'known') {
  /* 1. a cone of the loop knocked: the line drawn through the cones' own circle */
  const through = await go('ring', 'round the loop on the cones\' own circle', { line: 'ring', args: [1.5, 30], seconds: 60, hands: { CONE_SAFE: 0, CONE_COST: 0 } }, false);
  const rs = through.d.rec.map(r => r[col('ring')]), knocks = through.d.rec.map((r, i) => i > 0 && r[N.CONES] > through.d.rec[i - 1][N.CONES] ? i : -1).filter(i => i > 0);
  const zeroAfter = knocks.every(i => rs[Math.min(rs.length - 1, i)] <= 1);
  out.known = { knock: { cones: through.d.cones, knocks: knocks.length, best: through.d.best.ring, zeroAfter } };
  P.say(knocks.length >= 1 && zeroAfter, 'known answer: a cone of the loop knocked starts the count again: driven on the cones\' circle the car knocks ' + through.d.cones + ' cones and the count is at most 1 on each knocking step (best ' + through.d.best.ring + ')');
  /* 2. outside the lane counts nothing: two laps sliding inside the ring of cones */
  const inner = await go('ring', 'round the loop inside its cones', { line: 'ring', args: [2, ground.park.ring.r - 7], seconds: 80 }, false);
  out.known.inside = { best: inner.d.best.ring, again: inner.re.ring, sliding: inner.d.best.slide, cones: inner.d.cones };
  /* inside the cones the count never grows: at most the cone passed on the way in through the lane, against 16 a lap in it */
  const insideSeries = inner.d.rec.map(r => r[col('ring')]), deep = inner.d.rec.map((r, i) => Math.hypot(r[N.X] - ground.park.ring.x, r[N.Z] - ground.park.ring.z) < ground.park.ring.r ? i : -1).filter(i => i >= 0);
  const grew = deep.some(i => i > 0 && insideSeries[i] > insideSeries[i - 1]);
  out.known.inside.grewInside = grew;
  P.say(!grew && inner.d.best.ring <= 1 && inner.re.ring === inner.d.best.ring && inner.d.best.slide > 100, 'known answer: out of the lane counts nothing: two laps (' + inner.d.best.slide.toFixed(0) + ' m of slide) inside the cones never add a cone (best ' + inner.d.best.ring + ', the one passed in the lane on the way in; made again ' + inner.re.ring + '), against 16 a lap in the lane');
  /* 3. a crossing of the trap's line outside the piers is not a crossing: the runway driven 22 m north of its middle */
  const off = await go('trap', 'past the trap, outside its piers', { line: 'trap', args: [], seconds: 60, tail: 1, meddle: null }, false);
  out.known.trap = { judge: off.d.best.trap, again: off.re.trap };
  P.say(close('trap', off.d.best.trap, off.re.trap) && off.d.best.trap > 100, 'known answer: the trap\'s speed made again from the positions agrees: ' + off.d.best.trap.toFixed(1) + ' against ' + off.re.trap.toFixed(1) + ' km/h');
  const recs = off.d.rec.map(r => r.slice()); for (const r of recs) r[N.X] -= 22;
  const moved = N2.trapPasses(recs, ground);
  P.say(moved.length === 0, 'known answer: the same drive 22 m west (outside the piers) crosses the trap ' + moved.length + ' times');
}
out.errors = pg.errors.slice(0, 5);
P.say(pg.errors.length === 0, 'no page errors: ' + pg.errors.length + (pg.errors.length ? ' (' + pg.errors[0] + ')' : ''));
await P.finish(env, 'challenge-' + part + '.json', out);
