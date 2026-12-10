/* THE STUNT PARK'S SHAPE (briefs/PLAYGROUND.md). Free drift's ground:
   an open paved area, walled all round and flat, with places to drive
   to: a donut pad round a pillar, a figure eight round two pillars, a
   slalom of cones, a long curved wall to slide beside and two gates.
   Plain data and plain JavaScript, in the data contract every other
   ground uses (ground/track.js), so the physics drives on it as on any
   other: pillars and the long wall are walls like any wall.

   Every solid is round where a car can meet it (a pillar, a gate's
   piers, the long wall's ends): the physics tests the car's four
   corners and two side midpoints against a wall's faces, so a square
   corner could stand a metre inside the car's flank before either
   touched it; a 2 m radius cannot be more than a third of a metre in.
   And every solid is at least 3.2 m through: the physics pushes back a
   point up to 2.5 m behind a face (its guard against tunnelling), so a
   thinner wall would pull a car through from the other side.

   Units metres, x to the right and z towards the viewer on a plan, the
   start facing -z. Every number of the park's shape is in PARK, and of
   the park twice the size in PARK2.

   THE PARK TWICE THE SIZE (briefs/PARK-2.md, 30 November 2026), the
   default since the same day by the author's word after playing it
   ("It's good, make it the default"); ?park=1 is the park and the loan
   before it, to the bit (?park=2 still means on). It keeps the eight places where they stand
   (so the start sees what it always saw: the gate ahead, the donut
   pillar to the left, the eight to the right) and adds 90 m to the
   north and 125 m to the east, 2.05 times the area, with two new things
   to try in the added space: the big loop dead ahead of the start,
   beyond the cones (its pillar shows through the first gate, and a
   stranger who holds on straight arrives at it in about five seconds),
   a ring of cones to link one slide all the way round; and the speed
   trap at the north end of a runway up the east side. Off in Node,
   where there is no page to ask: a probe asks for it with
   stuntPark(true). */
const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();
export const PARK_TWO = !!query && query.get('park') !== '1';

export const PARK = {
  W:            300,          // m across (the car park it replaces was 150)
  H:            200,          // m deep (was 110): 3.6 times the area
  START:        { x: 0, z: 80, yaw: 0 },   // facing the first gate; the donut pillar ahead to the left, the figure eight's first pillar ahead to the right, the cone line beyond
  SOLID_R:      2.0,          // m, the radius of a pillar, a pier and the long wall's ends
  SOLID_SIDES:  12,           // faces of a round solid, as the physics sees it
  DONUT:        { x: -32, z: -18, rings: [12, 20, 28], reach: 30, h: 11 },   // the pillar, the rings painted round it, and how far out a donut still counts
  EIGHT:        { a: { x: 36, z: -14 }, b: { x: 82, z: -14 }, reach: 30, h: 9 },   // two pillars 46 m apart: a held slide's circle is about 20 m in radius
  WALL:         { x: -108, z: -20, r: 29, from: 100, to: 260 },   // the long wall: a curve round this centre at this radius (its centre line; it is 2 x SOLID_R through), from and to in degrees, open to the east. A held slide circles at 20 to 29 m, so it can follow the inside all the way round: 75 m of wall
  WALL_H:       1.0,          // m tall, as the park's edge
  WALL_FACES:   22,           // straight faces along each side of the curve
  SLALOM:       { z: -70, x0: -90, step: 30, n: 7 },   // cones in a line across the north side, 30 m apart: a slide changes sides in about that at speed
  GATES:        [
    { id: 'a', x: 0, z: 35, along: 'z', gap: 9, h: 6.5 },      // driven through north or south, dead ahead of the start
    { id: 'b', x: -100, z: 40, along: 'x', gap: 7, h: 6.5 },   // the narrow one, driven through east or west
  ],
  TOUR_DONUT:   28,           // m from the donut pillar that visits the pad
  TOUR_EIGHT:   24,           // m from either of the eight's pillars that visits it
};

/* THE PARK TWICE THE SIZE (?park=2): PARK's places where they stand, in
   a bigger wall, and the two new places. */
export const PARK2 = {
  /* 681 by 640 m since 7 December 2026, by the author's word ("there's
     very little downside to adding plenty of space around the playground
     so new players can really just free play"; and the speed trap: "I
     always crashed into walls ... there's not enough runway beyond the
     arch"): 150 m of open floor beyond the outermost thing in the park on
     the west, east and south, and 320 m beyond the speed trap's line to
     the north, where the loan needs 264 m from 225 km/h (the trap's gold)
     and 294 m from 250 km/h to a stop on BRAKE, a second to react
     included (game/test/park2/runout.js). Every place where it stood. Was 553 by
     378 m (-214 to 339, -234 to 144) from 6 December, 159 m north of the
     trap; before that 425 by 290 m, 2.05 times PARK's 300 by 200. */
  BOUNDS:       { minX: -401, maxX: 548, minZ: -427, maxZ: 346 },
  /* THE PLACES, SPREAD (7 December 2026, evening, by the author's word:
     "I want all of the different activities in the stunt park spread out
     much more and also spread out more evenly"). Until then they were
     packed north of the start, 40 to 110 m apart, as PARK's 300 by 200 m
     park left them. Now an even grid, 200 m between neighbours: the start
     and the first gate at the south middle; a middle row of the narrow
     gate, the donut pillar (dead ahead, beyond the first gate) and the
     figure eight; a far row of the long wall, the big loop and the cone
     line; the speed trap on its own runway out east. The park's edges
     keep 150 m of open floor beyond the outermost thing, and 320 m past
     the trap's line (game/test/park2/runout.js): 949 by 773 m (was 681
     by 640, and the places where PARK put them). PARK keeps its own, for
     the park of ?park=1. */
  SPREAD: {
    START:  { x: -20, z: 180, yaw: 0 },
    GATES:  [
      { id: 'a', x: -20, z: 120, along: 'z', gap: 9, h: 6.5 },     // dead ahead of the start, 60 m on
      { id: 'b', x: -220, z: 0, along: 'x', gap: 7, h: 6.5 },      // the narrow one, west of the donut
    ],
    DONUT:  { x: -20, z: 0, rings: [12, 20, 28], reach: 30, h: 11 },
    EIGHT:  { a: { x: 157, z: 0 }, b: { x: 203, z: 0 }, reach: 30, h: 9 },
    WALL:   { x: -220, z: -200, r: 29, from: 100, to: 260 },
    SLALOM: { z: -200, x0: 90, step: 50, n: 6 },   // 50 m apart and six cones since 10 December 2026 (the author still could not complete it by hand): at 30 m a steady hand could weave the loan through only up to about 80 km/h, and the loan runs faster (game/test/park2/slalom.js)
  },
  /* the big loop, north of the donut in the far row: a ring of cones round a pillar, to slide round outside the cones, in one chain. A held slide in the loan circles at 17 to 23 m (a held steer, with or without the slide, measured on open ground), inside the cones, so it asks for a lighter thumb: a part steer on the slider, or a held button let go now and then */
  RING:         { x: -20, z: -200, r: 30, out: 44, n: 16, h: 14 },   // the centre (a pillar, with the name on it, taller than the others so it shows over the cones from the start), the cones' radius, the lane's outer edge (painted), the cones round it, the pillar's height
  /* the speed trap: a runway up the east side, south to north, and the trap across it between two piers, with 320 m of open floor beyond it to the north to slow down in or turn (PARK2.BOUNDS) */
  TRAP:         { x: 380, z: -107, gap: 26, h: 7, from: 60, lane: 16 },   // the runway's middle (x), the trap's line across it (z: 167 m up the runway, about 240 m on a diagonal from the south west, 320 m short of the north wall), the gap between the piers, their height, where the runway's paint starts (z, its south end) and its width
  /* THE WAY OUT TO THE CAREER (5 December 2026, by the author's word:
     "there's no way to intuitively exit the stunt park ... add an exit as
     a physical thing they can drive through to begin their career"): an
     arch of two piers and a lettered beam on the open floor west of the
     start, by the south wall (159 m from it since the park grew on 7
     December 2026), driven through westward, away from the
     start (the other way it is only an arch). Off every line between the start and a place, and between the
     places (the nearest, the start to the narrow gate, passes 25 m north
     of its north pier), so nobody drives through it on the way to
     anything; the paint at the start points to it, and the map shows it.
     main.js parkExit judges the crossing and starts the career. */
  EXIT:         { x: -90, z: 186, gap: 10, h: 7 },   // 70 m west of the start, as it was
};
/* a round solid as a closed wall, its faces looking outwards */
function round(x, z, r, sides, kind, place) {
  const pts = [];
  for (let k = 0; k <= sides; k++) { const a = (k % sides) / sides * Math.PI * 2; pts.push({ x: x + Math.cos(a) * r, y: 0, z: z + Math.sin(a) * r }); }
  return { points: pts, kind, side: 'right', place };
}
/* the long wall: a curved band with a round end at each tip, one closed wall looking outwards */
function curvedWall(W, r, faces, sides, kind, place) {
  const a0 = W.from * Math.PI / 180, a1 = W.to * Math.PI / 180, pts = [], half = sides / 2;
  const at = (a, rad) => ({ x: W.x + Math.cos(a) * rad, y: 0, z: W.z + Math.sin(a) * rad });
  for (let k = 0; k <= faces; k++) pts.push(at(a0 + (a1 - a0) * k / faces, W.r + r));                       // the outside, from to
  { const c = at(a1, W.r); for (let k = 1; k < half; k++) { const a = a1 + k / half * Math.PI; pts.push({ x: c.x + Math.cos(a) * r, y: 0, z: c.z + Math.sin(a) * r }); } }   // round the far tip
  for (let k = 0; k <= faces; k++) pts.push(at(a1 + (a0 - a1) * k / faces, W.r - r));                       // the inside, back
  { const c = at(a0, W.r); for (let k = 1; k < half; k++) { const a = a0 + Math.PI + k / half * Math.PI; pts.push({ x: c.x + Math.cos(a) * r, y: 0, z: c.z + Math.sin(a) * r }); } }   // round the near tip
  pts.push({ ...pts[0] });
  return { points: pts, kind, side: 'right', place };
}
/* the gap between a point and the long wall's surface (negative inside it): W is park.wall */
export function wallGap(W, x, z) {
  const dx = x - W.x, dz = z - W.z;
  let a = Math.atan2(dz, dx); while (a < W.a0) a += 2 * Math.PI; while (a > W.a0 + 2 * Math.PI) a -= 2 * Math.PI;
  if (a <= W.a1) return Math.abs(Math.hypot(dx, dz) - W.r) - W.half;
  return Math.min(Math.hypot(x - W.tips[0].x, z - W.tips[0].z), Math.hypot(x - W.tips[1].x, z - W.tips[1].z)) - W.half;
}

/* THE GROUND. Besides the contract's fields it carries park: the
   places as the judge (park/challenges.js) and the scene (env/park.js)
   read them: solids (every round thing, with its height and the place
   it belongs to), and each place by name. */
export function stuntPark(two) {
  if (two === undefined) two = PARK_TWO;
  const P = two ? { ...PARK, ...PARK2.SPREAD } : PARK, hw = PARK.W / 2, hh = PARK.H / 2, r = P.SOLID_R, n = P.SOLID_SIDES;   // the park twice the size has its places spread (PARK2.SPREAD)
  const B = two ? PARK2.BOUNDS : { minX: -hw, maxX: hw, minZ: -hh, maxZ: hh };
  /* the outer wall, running clockwise seen from above with the park on its right */
  const ring = [{ x: B.minX, y: 0, z: B.minZ }, { x: B.maxX, y: 0, z: B.minZ }, { x: B.maxX, y: 0, z: B.maxZ }, { x: B.minX, y: 0, z: B.maxZ }, { x: B.minX, y: 0, z: B.minZ }];
  const walls = [{ points: ring, kind: 'tyres', side: 'left', place: 'edge' }];
  const solids = [];
  const pillar = (x, z, h, place, id) => { walls.push(round(x, z, r, n, 'pillar', place)); solids.push({ id, x, z, r, h, place }); };
  pillar(P.DONUT.x, P.DONUT.z, P.DONUT.h, 'donut', 'donut');
  pillar(P.EIGHT.a.x, P.EIGHT.a.z, P.EIGHT.h, 'eight', 'eight-a');
  pillar(P.EIGHT.b.x, P.EIGHT.b.z, P.EIGHT.h, 'eight', 'eight-b');
  const gates = P.GATES.map(g => {
    const off = g.gap / 2 + r, ax = g.along === 'z' ? 1 : 0, az = g.along === 'z' ? 0 : 1;   // the piers stand either side, across the way through
    const piers = [{ x: g.x - ax * off, z: g.z - az * off }, { x: g.x + ax * off, z: g.z + az * off }];
    piers.forEach((p, k) => pillar(p.x, p.z, g.h, 'gate-' + g.id, 'gate-' + g.id + '-' + k));
    return { id: g.id, x: g.x, z: g.z, along: g.along, gap: g.gap, h: g.h, piers };
  });
  walls.push(curvedWall(P.WALL, r, P.WALL_FACES, n, 'longwall', 'wall'));
  const cones = [];
  for (let i = 0; i < P.SLALOM.n; i++) cones.push({ x: P.SLALOM.x0 + i * P.SLALOM.step, z: P.SLALOM.z });
  const a0 = P.WALL.from * Math.PI / 180, a1 = P.WALL.to * Math.PI / 180, tip = a => ({ x: P.WALL.x + Math.cos(a) * P.WALL.r, z: P.WALL.z + Math.sin(a) * P.WALL.r });
  const park = {
    solids, gates,
    donut: { x: P.DONUT.x, z: P.DONUT.z, rings: P.DONUT.rings.slice(), reach: P.DONUT.reach, tour: P.TOUR_DONUT },
    eight: { a: { ...P.EIGHT.a }, b: { ...P.EIGHT.b }, reach: P.EIGHT.reach, tour: P.TOUR_EIGHT },
    wall: { x: P.WALL.x, z: P.WALL.z, r: P.WALL.r, a0, a1, half: r, h: P.WALL_H, tips: [tip(a0), tip(a1)] },
    slalom: { z: P.SLALOM.z, x: cones.map(c => c.x), first: 0, n: P.SLALOM.n },
    places: ['donut', 'eight', 'slalom', 'wall', 'gate-a', 'gate-b'],
  };
  if (two) {
    /* the big loop: its pillar, and its cones after the slalom's */
    const R = PARK2.RING, T = PARK2.TRAP;
    pillar(R.x, R.z, R.h, 'ring', 'ring');
    const first = cones.length;
    for (let i = 0; i < R.n; i++) { const a = i / R.n * Math.PI * 2; cones.push({ x: R.x + Math.cos(a) * R.r, z: R.z + Math.sin(a) * R.r }); }
    park.ring = { x: R.x, z: R.z, r: R.r, out: R.out, n: R.n, first };
    /* the speed trap: two piers either side of the runway, the line between them driven through north or south */
    const off = T.gap / 2 + r, piers = [{ x: T.x - off, z: T.z }, { x: T.x + off, z: T.z }];
    piers.forEach((p, k) => pillar(p.x, p.z, T.h, 'trap', 'trap-' + k));
    park.trap = { x: T.x, z: T.z, along: 'z', gap: T.gap, h: T.h, piers, from: T.from, lane: T.lane };
    /* the way out: two piers either side, the line between them driven through east or west */
    const X = PARK2.EXIT, xo = X.gap / 2 + r, xp = [{ x: X.x, z: X.z - xo }, { x: X.x, z: X.z + xo }];
    xp.forEach((p, k) => pillar(p.x, p.z, X.h, 'exit', 'exit-' + k));
    park.exit = { x: X.x, z: X.z, along: 'x', gap: X.gap, h: X.h, piers: xp, out: -1 };   // out: the side of its line the way out leads to (-1: west, away from the start)
    park.places.push('ring', 'trap');
    park.two = true;
  }
  return { name: 'stunt park', kind: 'park', length: 0, centre: [], walls, clips: [], start: { ...P.START }, checkpoints: [], bounds: { minX: B.minX, maxX: B.maxX, minZ: B.minZ, maxZ: B.maxZ }, cones, sections: {}, park };
}
