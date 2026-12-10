/* THE STUNT PARK, DRAWN (briefs/PLAYGROUND.md 1 and 3). Everything the
   park's ground (park/layout.js) needs that a track gets from its
   mesh: the slab and its faint bay lines (so the ground moves under the
   car), the outer wall, the pillars and the gates' piers with a beam
   across, the long curved wall in the orange the game already uses for
   a wall worth sliding close to, the paint on the ground at each place
   (the donut rings, the eight's two loops, the cone line, the wall's
   riding lane, the gates' thresholds), and each place's name carried
   high on its own solid as a band of letters, so a place reads from
   across the park and nothing new stands where a car drives. At night
   and in the rain: lamps round the outside with pools of light under
   them, a pool on each place, and the bands and the paint lit.

   A pillar or a pier between the camera and the car fades until the
   car shows through it (FADE), and comes back once it is clear:
   update() does it every frame from the camera and the car's pose, and
   solidsState() says how see-through each is for the sight probe.

   A place whose gold is won is dimmed: setWon({ id: level }).
   No image files: the letters are drawn on canvases. Every number of
   taste is in PARK_LOOK. */
import { buildProps } from './props.js';
import { LOOP } from '../tune.js';
import { VENUE_DRAW } from './venue.js';

/* the guided goal's beam (LOOP.PARK.GUIDE.BEAM): bright at the foot, gone at the top */
function beamTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d'), v = g.createLinearGradient(0, 256, 0, 0);
  v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.25, 'rgba(255,255,255,0.55)'); v.addColorStop(1, 'rgba(255,255,255,0)');
  const h = g.createLinearGradient(0, 0, 64, 0);
  g.fillStyle = v; g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = h; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const PARK_LOOK = {
  SLAB:        0x565864,
  BAY:         [0.3, 0.31, 0.35],   // the faint bay lines, linear
  BAY_EVERY:   20,           // m between lines
  BAY_DASH:    [5, 5],       // m of line and of gap
  BAY_WIDTH:   0.16,
  EDGE:        0x3a3f4a,     // the outer wall of tyres (its cap's colour where it is not banded)
  EDGE_BAND:   2,            // m of each red or white band along the outer wall, as the career's barriers are banded (VENUE_DRAW.BANDS, one 2 m segment each), since 8 December 2026: the author found the park's dark tyre wall still not clear
  EDGE_H:      1.0,
  PILLAR:      0xc9ccd6,
  PILLAR_FOOT: 0x23252e,     // a dark foot, so a pillar's base reads against the slab
  FOOT_H:      0.9,
  BAND_H:      2.6,          // m, the band of letters round a pillar's top
  BAND_OUT:    0.22,         // m it stands off the pillar
  BEAM:        [1.3, 1.3],   // m tall and deep, the beam across a gate
  POLE:        { r: 0.14, h: 7.5, band: 1.7 },   // the slim poles that carry a name where there is no pillar (the wall's tips, the cone line): radius, height, and the band's radius
  WALL:        0xff8a3c,     // the long wall: the game's orange for a wall to slide close to
  WALL_TOP:    0x8a4a22,
  PAINT_W:     0.34,         // m, the width of a painted line
  PAINT_Y:     0.03,
  PAINT:       { donut: 0x19d8ff, eight: 0xff2d8a, slalom: 0xffd34d, wall: 0xff8a3c, gate: 0x9be31c, start: 0xe8e4d8, ring: 0xb07cff, trap: 0xff5a5a, exit: 0xffffff },   // ring and trap: the park twice the size (briefs/PARK-2.md, ?park=2), in colours no other place uses
  PAINT_GAIN:  { dusk: 0.8, dawn: 0.8, night: 0.95, rain: 0.85 },   // unlit paint: how bright under each time of day
  BAND_GAIN:   { dusk: 0.95, dawn: 0.95, night: 1.0, rain: 0.95 },
  WON_DIM:     0.3,          // a place whose gold is won: its band and its paint at this share
  FADE:        { to: 0.16, time: 0.07, pad: 0.9, clear: 0.35 },   // a solid in the way: the opacity it falls to, the s it takes, the m round the sight line that counts as in the way, and the opacity under which the probe calls the car seen through it
  LAMP_EVERY:  50,           // m between lamps round the outside
  LAMP_BACK:   3.5,          // m outside the wall
  LAMP_HEAD:   [0, 7.95, -1.2],
  POOL:        { lamp: 16, place: 34, gain: { night: 0.05, rain: 0.03 }, colour: [1.0, 0.78, 0.5], lift: 0.045 },
  FLARE:       { size: 0.75, colour: [1.5, 1.17, 0.75], alpha: { night: 0.9, rain: 0.6 }, range: 320 },
  NAMES:       { donut: 'DONUTS', eight: 'EIGHT', 'gate-a': 'GATE', 'gate-b': 'NARROW', wall: 'WALL RIDE', slalom: 'SLALOM', ring: 'BIG LOOP', trap: 'SPEED TRAP', exit: 'CAREER' },
  /* WHAT TO DO THERE (5 December 2026, by the author's word: the park
     gave a player no clue what to do, and the cues should be in the
     world, as the names on the pillars are, not pop-ups): a second line
     under each name, the challenge's own words cut to a sign's
     (park/challenges.js) */
  HOW:         { donut: 'SLIDE ROUND IT', eight: 'SLIDE ROUND BOTH', 'gate-a': 'THROUGH SIDEWAYS', 'gate-b': 'THROUGH SIDEWAYS', wall: 'SLIDE ALONG IT', slalom: 'FOLLOW THE ARROWS', ring: 'SLIDE ROUND OUTSIDE', trap: 'FLAT OUT THROUGH', exit: 'DRIVE THROUGH TO RACE' },
  BAND2_H:     3.6,          // m, a band with a second line
  BEAM2:       [2.3, 1.3],   // m tall and deep, a beam with a second line
  /* the practice lines painted at the start, read from the car there:
     each line a plate on the ground, its letters drawn long so they read
     from the low chase camera as a road's markings do. {brake} is the
     input's own word (main.js sets ground.park.brakeWord) */
  PRACTISE:    { lines: ['STEER + {brake} = SLIDE', 'HOLD {brake} TO KEEP SLIDING'], x: 0, z0: -6, w: 11, l: 7.5, gap: 1.5, colour: 0xe8e4d8 },   // z0 from the start; two lines (a third, 25 m out, did not read from the start), 11 m across so the first fits a phone held upright
  /* the way to the exit: chevrons from the start's west side to the arch, and its name on the floor in front of it */
  EXIT_GUIDE:  { every: 7, from: 8, to: 12, size: 1.6 },
  /* THE WAY OUT, LIT (6 December 2026, by the author's word: "the start
     career arch should have pulsing lights making it clearer ... pulsing
     on the floor and pulse towards the arch with arrows. There should
     also be a message on the ground"). Glowing arrows on the floor from
     the start to the arch and on into it, lit by a wave that runs
     towards the arch, over the painted guide, and two lines on the floor
     before it. The arrows are one instanced mesh with a soft texture and
     a colour per arrow (drawn as the smoke is, the form known to draw on
     the author's phone), the wave set each frame in update(). */
  EXIT_PULSE: {
    every: 5,          // m between arrows along the way
    from: 6,           // m from the start to the first
    size: [5.2, 4.2],  // m across and along, glow included
    colour: 0xffd34d,  // warm yellow, as the starter the arch leads to
    base: 0.35,        // the arrow's own light between waves
    peak: 2.2,         // at the crest of a wave (over 1: added light, so it glows over a pale floor and blooms where there is bloom)
    speed: 16,         // m/s the waves run towards the arch
    wave: 30,          // m from one wave to the next
    sharp: 5,          // how narrow a crest is (a power of the wave)
    lines: [{ text: 'DRIVE THROUGH THE ARCH', at: 34 }, { text: 'TO START YOUR CAREER', at: 23 }],   // m before the arch, along the way; the far line read first, and higher on the screen
    line: [16, 5.2],   // m across and along each line's plate
    clear: 3.5,        // m of floor kept clear of arrows round a line
  },
  /* THE SLALOM'S WAY THROUGH (8 December 2026, the author on a desktop: "the slalom is too difficult and poorly marked, it's hard to see how to do it successfully"). A dashed line ran straight through the cones, which reads as a line to drive along, into every cone. Now glowing arrows on the floor weave through them, each cone passed on the side its ticks show, the other side from the one before, with a wave running along them the way to go, built as the way out's arrows are. */
  SLALOM_PATH: {
    amp: 4,            // m either side of the cone line the way passes each cone (5.5 with the cones 30 m apart; 4 with 50 m, a gentler weave: a 63 m radius at its tightest)
    every: 4,          // m between arrows along the line
    lead: 26,          // m of arrows before the first cone, so the way in is seen from afar
    tail: 10,          // m after the last
    size: [4.6, 5.0],  // m across and along, glow included (long, so it reads from a low camera)
    base: 0.4, peak: 2.0, speed: 14, wave: 24, sharp: 5,
    ease: 'EASE OFF: 100 KM/H', easeAt: 14,   // painted on the cone line, m before the first arrow (the park twice the size only)
  },
  /* the park twice the size's paint: the big loop's lane and the runway */
  RUNWAY:      { dash: [6, 6], bars: 5, chevrons: [40, 70, 100], run_on: 30 },   // m of edge line and gap, the start's bars, chevrons at these m before the trap, and paint carried on past it
  RING_ARROWS: 8,            // arrows round the loop's lane, pointing the way round (either way counts; the arrows only say it goes round)
};

/* which challenge a place's band belongs to, for the dimming */
const CHALLENGE_OF = { donut: 'donut', eight: 'eight', 'gate-a': 'gate', 'gate-b': 'gate', wall: 'wall', slalom: 'slalom', ring: 'ring', trap: 'trap' };
const paintOf = place => PARK_LOOK.PAINT[place.startsWith('gate') ? 'gate' : place];

/* a band of letters: the name twice round, in the place's colour on dark */
function bandTexture(THREE, text, hex, how, fit) {
  const room = c2 => Math.min(c2 - 70, c2 * (fit || 1) * 0.92);   // a beam's ends stand inside its piers: fit is the share of it that shows
  const c = document.createElement('canvas'); c.width = 1536; c.height = how ? 354 : 256;
  const g = c.getContext('2d'), col = '#' + hex.toString(16).padStart(6, '0');
  g.fillStyle = '#10121c'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = col; g.fillRect(0, 0, c.width, 26); g.fillRect(0, c.height - 26, c.width, 26);
  g.font = '900 150px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let k = 0; k < 2; k++) { g.fillStyle = col; g.fillText(text, c.width / 2 * (k + 0.5), how ? 118 : c.height / 2 + 8, room(c.width / 2)); }
  /* the second line: what to do there, in white so it reads as an instruction under the place's own colour */
  if (how) { g.font = '800 86px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; for (let k = 0; k < 2; k++) { g.fillStyle = '#f4f4f4'; g.fillText(how, c.width / 2 * (k + 0.5), 252, room(c.width / 2)); } }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

/* letters on the ground: one line on a canvas, drawn on a plate w by l
   metres lying flat, its top towards -z turned by yaw, so it reads from
   a car facing the plate's top */
/* one arrow of the way out: a chevron pointing up the texture (towards -v), with a soft glow round it */
function arrowTexture(THREE) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.strokeStyle = '#ffffff'; g.lineCap = 'round'; g.lineJoin = 'round';
  g.shadowColor = 'rgba(255,255,255,0.9)';
  for (const [w, blur, a] of [[30, 26, 0.35], [18, 14, 0.6], [11, 0, 1]]) {
    g.globalAlpha = a; g.lineWidth = w; g.shadowBlur = blur;
    g.beginPath(); g.moveTo(24, 92); g.lineTo(64, 40); g.lineTo(104, 92); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function plateTexture(THREE, text, hex, wide) {
  const c = document.createElement('canvas'); c.width = wide ? 2048 : 1024; c.height = 256;
  const g = c.getContext('2d'), col = '#' + hex.toString(16).padStart(6, '0');
  g.clearRect(0, 0, c.width, c.height);
  g.font = '900 200px system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = col; g.fillText(text, c.width / 2, c.height / 2 + 10, c.width - 40);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function buildPark(THREE, ground, o) {
  const K = PARK_LOOK, G = ground.park, b = ground.bounds, preset = o.preset, dark = !!preset.lamps;
  /* the second lines and the taller bands and beams are the park twice the size's (5 December 2026); the old park (?park=1) keeps its one line */
  const HOW = G.exit ? K.HOW : {}, BH = G.exit ? K.BAND2_H : K.BAND_H, BM = G.exit ? K.BEAM2 : K.BEAM, fitOf = f => (G.exit ? f : undefined);
  const group = new THREE.Group(); group.name = 'park';
  const disposables = [];
  const keep = x => { disposables.push(x); return x; };
  const info = { lamps: 0, pools: 0, bands: 0 };

  /* ---- the slab ---- */
  {
    const geo = keep(new THREE.PlaneGeometry(b.maxX - b.minX, b.maxZ - b.minZ));
    const mat = keep(preset.wet ? new THREE.MeshStandardMaterial({ color: K.SLAB, roughness: 0.35 }) : new THREE.MeshLambertMaterial({ color: K.SLAB }));
    const slab = new THREE.Mesh(geo, mat);
    slab.rotation.x = -Math.PI / 2; slab.position.set((b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2); slab.receiveShadow = true; slab.name = 'park:slab';
    group.add(slab);
  }

  /* ---- paint: quads on the ground, one mesh, unlit so it reads under any light ---- */
  const pos = [], col = [], tag = [];   // tag: which place each vertex belongs to, for the dimming
  const c3 = new THREE.Color();
  const places = ['bay', 'start', 'donut', 'eight', 'slalom', 'wall', 'gate', 'ring', 'trap', 'exit'];
  function quad(p0, p1, p2, p3, rgb, place) { for (const p of [p0, p1, p2, p0, p2, p3]) { pos.push(p[0], K.PAINT_Y, p[1]); col.push(rgb[0], rgb[1], rgb[2]); tag.push(places.indexOf(place)); } }
  const rgbOf = hex => { c3.setHex(hex); return [c3.r, c3.g, c3.b]; };
  function stroke(x0, z0, x1, z1, w, rgb, place) {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
    quad([x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz], rgb, place);
  }
  function ring(cx, cz, r, w, rgb, place, a0, a1, dash) {
    const from = a0 === undefined ? 0 : a0, to = a1 === undefined ? Math.PI * 2 : a1, n = Math.max(8, Math.round(Math.abs(to - from) * r / 2.2));
    for (let k = 0; k < n; k++) {
      if (dash && k % 2) continue;
      const a = from + (to - from) * k / n, c = from + (to - from) * (k + 1) / n;
      quad([cx + Math.cos(a) * (r - w / 2), cz + Math.sin(a) * (r - w / 2)], [cx + Math.cos(c) * (r - w / 2), cz + Math.sin(c) * (r - w / 2)], [cx + Math.cos(c) * (r + w / 2), cz + Math.sin(c) * (r + w / 2)], [cx + Math.cos(a) * (r + w / 2), cz + Math.sin(a) * (r + w / 2)], rgb, place);
    }
  }
  /* the bay lines: faint dashes both ways */
  for (let x = Math.ceil((b.minX + 10) / K.BAY_EVERY) * K.BAY_EVERY; x < b.maxX - 5; x += K.BAY_EVERY) for (let z = b.minZ + 6; z < b.maxZ - 6 - K.BAY_DASH[0]; z += K.BAY_DASH[0] + K.BAY_DASH[1]) stroke(x, z, x, z + K.BAY_DASH[0], K.BAY_WIDTH, K.BAY, 'bay');
  for (let z = Math.ceil((b.minZ + 10) / K.BAY_EVERY) * K.BAY_EVERY; z < b.maxZ - 5; z += K.BAY_EVERY) for (let x = b.minX + 6; x < b.maxX - 6 - K.BAY_DASH[0]; x += K.BAY_DASH[0] + K.BAY_DASH[1]) stroke(x, z, x + K.BAY_DASH[0], z, K.BAY_WIDTH, K.BAY, 'bay');
  /* the start: a box round the car */
  { const s = ground.start, rgb = rgbOf(K.PAINT.start), w = 1.9, l = 3.2; stroke(s.x - w, s.z - l, s.x + w, s.z - l, 0.2, rgb, 'start'); stroke(s.x - w, s.z - l, s.x - w, s.z + l, 0.2, rgb, 'start'); stroke(s.x + w, s.z - l, s.x + w, s.z + l, 0.2, rgb, 'start'); }
  /* the donut pad: its rings */
  { const rgb = rgbOf(K.PAINT.donut); G.donut.rings.forEach((r, i) => ring(G.donut.x, G.donut.z, r, K.PAINT_W * (i === 0 ? 1.6 : 1), rgb, 'donut', undefined, undefined, i === 2)); }
  /* the figure eight: a loop round each pillar, meeting between them */
  { const rgb = rgbOf(K.PAINT.eight), E = G.eight, r = Math.hypot(E.b.x - E.a.x, E.b.z - E.a.z) / 2; ring(E.a.x, E.a.z, r, K.PAINT_W, rgb, 'eight'); ring(E.b.x, E.b.z, r, K.PAINT_W, rgb, 'eight'); }
  /* the cone line: ticks on the side of every cone where to pass it (no line through the cones since 8 December 2026: it read as a line to drive along; the way through is SLALOM_PATH's arrows) */
  {
    const rgb = rgbOf(K.PAINT.slalom), S = G.slalom;
    S.x.forEach((x, i) => { const s = i % 2 ? 1 : -1; for (const k of [0, 1, 2]) { const z = S.z + s * (3 + k * 1.5); stroke(x - 1.6 + k * 0.4, z, x, z + s * 1.0, K.PAINT_W * 0.8, rgb, 'slalom'); stroke(x + 1.6 - k * 0.4, z, x, z + s * 1.0, K.PAINT_W * 0.8, rgb, 'slalom'); } });
  }
  /* the long wall: the edge of its riding lane, o.wallNear from its inside face */
  { const rgb = rgbOf(K.PAINT.wall), W = G.wall; ring(W.x, W.z, W.r - W.half - (o.wallNear || 2.5) - 1.8, K.PAINT_W, rgb, 'wall', W.a0, W.a1, true); }
  /* the gates: a threshold across the gap and chevrons pointing in from both sides */
  for (const g of G.gates) {
    const rgb = rgbOf(K.PAINT.gate), ax = g.along === 'z' ? 1 : 0, az = 1 - ax, h = g.gap / 2;
    stroke(g.x - ax * h, g.z - az * h, g.x + ax * h, g.z + az * h, K.PAINT_W * 1.5, rgb, 'gate');
    for (const s of [-1, 1]) for (const k of [1, 2, 3]) {
      const d = s * (4 + k * 3.2), tx = g.x + az * d, tz = g.z + ax * d, bx = g.x + az * (d + s * 1.6), bz = g.z + ax * (d + s * 1.6);
      stroke(bx - ax * 1.7, bz - az * 1.7, tx, tz, K.PAINT_W, rgb, 'gate'); stroke(bx + ax * 1.7, bz + az * 1.7, tx, tz, K.PAINT_W, rgb, 'gate');
    }
  }
  /* the way out (park/layout.js EXIT): a threshold across it and chevrons pointing in from both sides, as a gate's, and chevrons along the floor from the start to it */
  if (G.exit) {
    const g = G.exit, rgb = rgbOf(K.PAINT.exit), ax = g.along === 'z' ? 1 : 0, az = 1 - ax, h = g.gap / 2;
    stroke(g.x - ax * h, g.z - az * h, g.x + ax * h, g.z + az * h, K.PAINT_W * 1.5, rgb, 'exit');
    for (const sx of [-1, 1]) for (const k of [1, 2, 3]) {
      const d = sx * (4 + k * 3.2), tx = g.x + az * d, tz = g.z + ax * d, bx = g.x + az * (d + sx * 1.6), bz = g.z + ax * (d + sx * 1.6);
      stroke(bx - ax * 1.7, bz - az * 1.7, tx, tz, K.PAINT_W, rgb, 'exit'); stroke(bx + ax * 1.7, bz + az * 1.7, tx, tz, K.PAINT_W, rgb, 'exit');
    }
    const s0 = ground.start, Gd = K.EXIT_GUIDE, dx = g.x - s0.x, dz = g.z - s0.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len, nx = -uz, nz = ux;
    for (let d = Gd.from; d < len - Gd.to; d += Gd.every) {
      const tx = s0.x + ux * (d + Gd.size), tz = s0.z + uz * (d + Gd.size), bx = s0.x + ux * d, bz = s0.z + uz * d;
      stroke(bx + nx * Gd.size, bz + nz * Gd.size, tx, tz, K.PAINT_W * 0.9, rgb, 'exit'); stroke(bx - nx * Gd.size, bz - nz * Gd.size, tx, tz, K.PAINT_W * 0.9, rgb, 'exit');
    }
  }
  /* the park twice the size: the big loop's lane (a line just outside the cones, the lane's outer edge dashed, arrows round it) and the runway (its edges, bars at its start, chevrons into the trap and the trap's line) */
  if (G.ring) {
    const Rg = G.ring, rgb = rgbOf(K.PAINT.ring), mid = (Rg.r + LOOP.PARK.RING_IN + Rg.out) / 2;
    ring(Rg.x, Rg.z, Rg.r + LOOP.PARK.RING_IN, K.PAINT_W, rgb, 'ring');
    ring(Rg.x, Rg.z, Rg.out, K.PAINT_W * 1.3, rgb, 'ring', undefined, undefined, true);
    for (let k = 0; k < K.RING_ARROWS; k++) {
      const a = (k + 0.5) / K.RING_ARROWS * Math.PI * 2, tx = -Math.sin(a), tz = Math.cos(a), px = Rg.x + Math.cos(a) * mid, pz = Rg.z + Math.sin(a) * mid, rx = Math.cos(a), rz = Math.sin(a);
      for (const s2 of [-1, 1]) stroke(px - tx * 2.2 + rx * s2 * 2.4, pz - tz * 2.2 + rz * s2 * 2.4, px + tx * 1.2, pz + tz * 1.2, K.PAINT_W * 1.2, rgb, 'ring');
    }
  }
  if (G.trap) {
    /* the runway runs north (-z) from T.from to the trap at T.z and on past it */
    const T = G.trap, R2 = K.RUNWAY, rgb = rgbOf(K.PAINT.trap), h = T.lane / 2, z1 = T.z - R2.run_on;
    for (const sx of [-1, 1]) for (let z = T.from; z > z1; z -= R2.dash[0] + R2.dash[1]) stroke(T.x + sx * h, z, T.x + sx * h, Math.max(z1, z - R2.dash[0]), K.PAINT_W, rgb, 'trap');
    for (let k = 0; k < R2.bars; k++) stroke(T.x - h + 1, T.from - 2 - k * 1.6, T.x + h - 1, T.from - 2 - k * 1.6, K.PAINT_W * 1.4, rgb, 'trap');
    for (const d of R2.chevrons) for (const sx of [-1, 1]) stroke(T.x + sx * 4.5, T.z + d + 3, T.x, T.z + d - 1.5, K.PAINT_W * 1.2, rgb, 'trap');
    stroke(T.x - T.gap / 2, T.z, T.x + T.gap / 2, T.z, K.PAINT_W * 2.2, rgb, 'trap');
  }
  /* the park twice the size's solids stand on a dark foot painted round their base (main's pillars have a foot of their own) */
  for (const q of G.solids) if (q.place === 'ring' || q.place === 'trap') { const rgb = rgbOf(K.PILLAR_FOOT); for (let k = 0; k < 4; k++) ring(q.x, q.z, q.r + 0.35 + k * 0.5, 0.55, rgb, 'bay'); }
  const paintGeo = keep(new THREE.BufferGeometry());
  paintGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const base = new Float32Array(col), colours = new THREE.Float32BufferAttribute(col, 3);
  paintGeo.setAttribute('color', colours);
  const paintMat = keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true }));
  paintMat.color.setScalar(K.PAINT_GAIN[preset.name] || 0.8);
  const paint = new THREE.Mesh(paintGeo, paintMat); paint.name = 'park:paint'; paint.frustumCulled = false; paint.renderOrder = 1;
  group.add(paint);
  info.paintTriangles = pos.length / 9;

  /* ---- the outer wall and the long wall ---- */
  function wallStrip(points, h, colour, lit, name) {
    const list = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const p = points[i], q = points[i + 1];
      list.push(p.x, 0, p.z, q.x, 0, q.z, q.x, h, q.z, p.x, 0, p.z, q.x, h, q.z, p.x, h, p.z);
    }
    const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, keep(new THREE.MeshLambertMaterial({ color: colour, side: THREE.DoubleSide, emissive: colour, emissiveIntensity: lit ? (dark ? 0.35 : 0.08) : 0 })));
    m.name = name; m.castShadow = true; m.receiveShadow = true; group.add(m);
    return m;
  }
  {
    /* the tyres: a band half a metre through, as the car park's was, painted in red and white bands as the career's barriers are (EDGE_BAND, VENUE_DRAW.BANDS; 8 December 2026), its two faces and its top alike, the bands running on round the corners */
    const ring0 = ground.walls.find(w => w.place === 'edge').points, t = 0.5, H = K.EDGE_H;
    const bands = VENUE_DRAW.BANDS.map(h => new THREE.Color().setHex(h)), pos = [], col = [];
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    let k = 0;
    for (let i = 0; i + 1 < ring0.length; i++) {
      const p = ring0[i], q = ring0[i + 1], len = Math.hypot(q.x - p.x, q.z - p.z), n = Math.max(1, Math.round(len / K.EDGE_BAND));
      let nx = -(q.z - p.z) / len, nz = (q.x - p.x) / len; if (nx * ((p.x + q.x) / 2 - cx) + nz * ((p.z + q.z) / 2 - cz) < 0) { nx = -nx; nz = -nz; }   // outwards, away from the park's middle
      const out = u => ({ x: u.x + nx * t, z: u.z + nz * t });
      for (let j = 0; j < n; j++, k++) {
        const f0 = j / n, f1 = (j + 1) / n, a = { x: p.x + (q.x - p.x) * f0, z: p.z + (q.z - p.z) * f0 }, c = { x: p.x + (q.x - p.x) * f1, z: p.z + (q.z - p.z) * f1 }, ao = out(a), co = out(c), C = bands[k % bands.length];
        for (const [u, v] of [[a, c], [ao, co]]) pos.push(u.x, 0, u.z, v.x, 0, v.z, v.x, H, v.z, u.x, 0, u.z, v.x, H, v.z, u.x, H, u.z);   // the inside face, then the outside
        pos.push(a.x, H, a.z, c.x, H, c.z, co.x, H, co.z, a.x, H, a.z, co.x, H, co.z, ao.x, H, ao.z);   // the top
        for (let v = 0; v < 18; v++) col.push(C.r, C.g, C.b);
      }
    }
    const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }))); m.name = 'park:edge'; m.castShadow = true; m.receiveShadow = true; group.add(m);
    info.edgeBands = k;
  }
  {
    const lw = ground.walls.find(w => w.place === 'wall'), W = G.wall;
    wallStrip(lw.points, W.h, K.WALL, true, 'park:longwall');
    /* its top: a strip along the curve between its two faces, and a half disc over each round tip */
    const top = [], n = 48, at = (a, r) => [W.x + Math.cos(a) * r, W.h, W.z + Math.sin(a) * r];
    for (let k = 0; k < n; k++) {
      const a = W.a0 + (W.a1 - W.a0) * k / n, c = W.a0 + (W.a1 - W.a0) * (k + 1) / n;
      top.push(...at(a, W.r - W.half), ...at(c, W.r - W.half), ...at(c, W.r + W.half), ...at(a, W.r - W.half), ...at(c, W.r + W.half), ...at(a, W.r + W.half));
    }
    for (const [t, a0] of [[W.tips[0], W.a0 + Math.PI], [W.tips[1], W.a1]]) for (let k = 0; k < 8; k++) {
      const a = a0 + k / 8 * Math.PI, c = a0 + (k + 1) / 8 * Math.PI;
      top.push(t.x, W.h, t.z, t.x + Math.cos(a) * W.half, W.h, t.z + Math.sin(a) * W.half, t.x + Math.cos(c) * W.half, W.h, t.z + Math.sin(c) * W.half);
    }
    const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, keep(new THREE.MeshLambertMaterial({ color: K.WALL_TOP, side: THREE.DoubleSide }))); m.name = 'park:longwall-top'; m.receiveShadow = true; group.add(m);
  }

  /* ---- the round solids, each its own materials so each can fade ---- */
  const bands = [];     // { place, mat }: for the dimming
  const solids = [];    // { id, x, z, r, h, opacity, mats }
  function band(place, x, y, z, r, h) {
    const tex = keep(bandTexture(THREE, K.NAMES[place], paintOf(place), HOW[place]));
    const mat = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true, side: THREE.DoubleSide }));
    mat.color.setScalar(K.BAND_GAIN[preset.name] || 0.95);
    const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r, h, 28, 1, true)), mat);
    m.position.set(x, y, z); m.name = 'park:band'; m.renderOrder = 2; group.add(m);
    bands.push({ place, mat, gain: K.BAND_GAIN[preset.name] || 0.95 }); info.bands++;
    return mat;
  }
  for (const s of G.solids) {
    if (s.place === 'ring' || s.place === 'trap') continue;   // the park twice the size's own: built below, one mesh a place
    const body = keep(new THREE.MeshLambertMaterial({ color: K.PILLAR, transparent: true })), foot = keep(new THREE.MeshLambertMaterial({ color: K.PILLAR_FOOT, transparent: true }));
    const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(s.r, s.r, s.h - K.FOOT_H, 20)), body);
    m.position.set(s.x, K.FOOT_H + (s.h - K.FOOT_H) / 2, s.z); m.castShadow = true; m.receiveShadow = true; m.name = 'park:pillar'; m.renderOrder = 2; group.add(m);
    const f = new THREE.Mesh(keep(new THREE.CylinderGeometry(s.r + 0.02, s.r + 0.02, K.FOOT_H, 20)), foot);
    f.position.set(s.x, K.FOOT_H / 2, s.z); f.castShadow = true; f.name = 'park:pillar'; f.renderOrder = 2; group.add(f);
    const mats = [body, foot];
    /* the donut pillar and the eight's two carry their name; a gate's name is on its beam */
    if (!s.place.startsWith('gate') && s.place !== 'trap' && s.place !== 'exit') mats.push(band(s.place, s.x, s.h - BH / 2 - 0.25, s.z, s.r + K.BAND_OUT, BH));
    solids.push({ id: s.id, x: s.x, z: s.z, r: s.r, h: s.h, place: s.place, opacity: 1, mats });
  }
  /* THE PARK TWICE THE SIZE'S SOLIDS (briefs/PARK-2.md): the big loop's
     pillar and the speed trap's two piers, each place one mesh in the
     pillars' own material (so the first frame compiles nothing main's
     park does not: game/test/park2/pipelines.js), and their dark feet
     painted on the ground in the paint's one mesh, so each place adds
     one draw call where main's pieces take two a solid: on WebGPU the
     submission grows with the draw calls (game/test/park2/cost.js). A
     place's solids fade together. */
  const merged = place => {
    const list = G.solids.filter(q => q.place === place);
    if (!list.length) return null;
    const pos = [], nor = [], uvs = [];
    for (const q of list) {
      const g = new THREE.CylinderGeometry(q.r, q.r, q.h, 20).toNonIndexed(), P = g.attributes.position.array, Nn = g.attributes.normal.array, Uv = g.attributes.uv.array;
      for (let i = 0; i < P.length; i += 3) { pos.push(P[i] + q.x, P[i + 1] + q.h / 2, P[i + 2] + q.z); nor.push(Nn[i], Nn[i + 1], Nn[i + 2]); }
      for (let i = 0; i < Uv.length; i++) uvs.push(Uv[i]);
      g.dispose();
    }
    const geo = keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const mat = keep(new THREE.MeshLambertMaterial({ color: K.PILLAR, transparent: true }));
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.name = 'park:pillar'; m.renderOrder = 2; group.add(m);
    const mats = [mat];
    for (const q of list) solids.push({ id: q.id, x: q.x, z: q.z, r: q.r, h: q.h, place: q.place, opacity: 1, mats, shared: place });
    return mats;
  };
  if (G.ring) { const mats = merged('ring'), q = G.solids.find(o => o.place === 'ring'); mats.push(band('ring', q.x, q.h - BH / 2 - 0.25, q.z, q.r + K.BAND_OUT, BH)); }
  if (G.trap) merged('trap');
  /* the gates' beams, lettered both sides, fading with their piers */
  for (const [place, g] of G.gates.map(q => ['gate-' + q.id, q]).concat(G.exit ? [['exit', G.exit]] : [])) {
    const len = g.gap + 4 * g.piers.length, tex = keep(bandTexture(THREE, K.NAMES[place], paintOf(place), HOW[place], fitOf(g.gap / len)));
    tex.repeat.set(1 / 2, 1);
    const face = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true })), side = keep(new THREE.MeshLambertMaterial({ color: K.PILLAR_FOOT, transparent: true }));
    face.color.setScalar(K.BAND_GAIN[preset.name] || 0.95);
    const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(len, BM[0], BM[1])), [side, side, side, side, face, face]);
    beam.position.set(g.x, g.h - BM[0] / 2, g.z); if (g.along === 'x') beam.rotation.y = Math.PI / 2;
    beam.castShadow = true; beam.name = 'park:beam'; beam.renderOrder = 2; group.add(beam);
    bands.push({ place, mat: face, gain: K.BAND_GAIN[preset.name] || 0.95 }); info.bands++;
    for (const s of solids) if (s.place === place) s.mats.push(face, side);
  }
  /* the speed trap's beam (the park twice the size), lettered, one material all round (one draw call), fading with its piers */
  if (G.trap) {
    const T = G.trap, place = 'trap', len = T.gap + 4 * T.piers.length, tex = keep(bandTexture(THREE, K.NAMES[place], paintOf(place), HOW[place], fitOf(T.gap / len)));
    tex.repeat.set(1 / 2, 1);
    const face = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true }));
    face.color.setScalar(K.BAND_GAIN[preset.name] || 0.95);
    const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(len, BM[0], BM[1])), face);
    beam.position.set(T.x, T.h - BM[0] / 2, T.z);   // across the runway, east to west
    beam.castShadow = true; beam.name = 'park:beam'; beam.renderOrder = 2; group.add(beam);
    bands.push({ place, mat: face, gain: K.BAND_GAIN[preset.name] || 0.95 }); info.bands++;
    const sm = solids.find(q => q.place === place); if (sm) sm.mats.push(face);
  }
  /* a slim pole with a band where a place has no pillar: one on each tip of the long wall, one behind the middle of the cone line */
  function pole(place, x, z, y0) {
    const P = K.POLE, m = new THREE.Mesh(keep(new THREE.CylinderGeometry(P.r, P.r, P.h - y0, 8)), keep(new THREE.MeshLambertMaterial({ color: K.PILLAR })));
    m.position.set(x, y0 + (P.h - y0) / 2, z); m.name = 'park:pole'; group.add(m);
    band(place, x, P.h - BH / 2, z, P.band, BH);
  }
  for (const t of G.wall.tips) pole('wall', t.x, t.z, G.wall.h);
  { const S = G.slalom; pole('slalom', (S.x[0] + S.x[S.n - 1]) / 2, S.z - 16, 0); }

  /* ---- letters on the ground: the practice lines at the start, and CAREER before the way out ---- */
  function plate(text, hex, x, z, w, l, yaw, wide) {
    const mat = keep(new THREE.MeshBasicMaterial({ map: keep(plateTexture(THREE, text, hex, wide)), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    mat.color.setScalar(K.PAINT_GAIN[preset.name] || 0.8);
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, l)), mat);
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, yaw || 0, 0); m.position.set(x, K.PAINT_Y + 0.005, z); m.renderOrder = 1; m.name = 'park:plate'; group.add(m);
    info.plates = (info.plates || 0) + 1;
    return m;
  }
  if (G.exit) {
    const Pr = K.PRACTISE, word = G.brakeWord || 'BRAKE';
    Pr.lines.forEach((t, i) => plate(t.replace('{brake}', word), Pr.colour, ground.start.x + Pr.x, ground.start.z + Pr.z0 - i * (Pr.l + Pr.gap) - Pr.l / 2, Pr.w, Pr.l, 0));
    /* CAREER on the floor before the arch, on the start's side, read by a car driving to it */
    const g = G.exit, s0 = ground.start, yaw = Math.atan2(-(g.x - s0.x), -(g.z - s0.z));
    const Pu = K.EXIT_PULSE, dx = g.x - s0.x, dz = g.z - s0.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    for (const ln of Pu.lines) plate(ln.text, K.PAINT.exit, g.x - ux * ln.at, g.z - uz * ln.at, Pu.line[0], Pu.line[1], yaw, true);
    /* the speed the slalom allows, on the floor before its arrows, read by a car coming up the cone line from the west (10 December 2026: a steady hand weaves the loan through the cones up to about 108 km/h, a hand a fifth of a second late up to about 94, game/test/park2/slalom.js) */
    const Sl = G.slalom, Sp = K.SLALOM_PATH;
    plate(Sp.ease, K.PAINT.slalom, Sl.x[0] - Sp.lead - Sp.easeAt, Sl.z, Pu.line[0], Pu.line[1], -Math.PI / 2, true);
  }
  /* ---- the way out, lit: arrows on the floor with a wave running to the arch (EXIT_PULSE) ---- */
  const beacon = { n: 0, t: 0, at: [], mesh: null };
  if (G.exit) {
    const Pu = K.EXIT_PULSE, g = G.exit, s0 = ground.start, dx = g.x - s0.x, dz = g.z - s0.z, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const yaw = Math.atan2(-ux, -uz);   // an arrow pointing along the way, towards the arch
    const list = [];
    for (let d = Pu.from; d < len - 1; d += Pu.every) {
      const a = len - d;   // m before the arch
      if (Pu.lines.some(ln => Math.abs(a - ln.at) < Pu.line[1] / 2 + Pu.clear)) continue;
      list.push({ x: s0.x + ux * d, z: s0.z + uz * d, a, yaw });
    }
    /* and on through the arch along its own line, the way it counts (park.exit.out) */
    const ox = g.along === 'x' ? g.out : 0, oz = g.along === 'z' ? g.out : 0, oyaw = Math.atan2(-ox, -oz);
    for (const a of [0, -Pu.every]) list.push({ x: g.x - ox * a, z: g.z - oz * a, a, yaw: oyaw });
    const geo = keep(new THREE.PlaneGeometry(Pu.size[0], Pu.size[1]));
    geo.rotateX(-Math.PI / 2);
    const mat = keep(new THREE.MeshBasicMaterial({ map: keep(arrowTexture(THREE)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), cl = new THREE.Color(Pu.colour);
    list.forEach((p, i) => { e.set(0, p.yaw, 0); q.setFromEuler(e); at.set(p.x, K.PAINT_Y + 0.012, p.z); m4.compose(at, q, one); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cl.clone().multiplyScalar(Pu.base)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    mesh.name = 'park:exitpulse'; mesh.renderOrder = 2; mesh.frustumCulled = false;
    group.add(mesh);
    Object.assign(beacon, { n: list.length, at: list.map(p => p.a), mesh, colour: cl, pts: list });
    info.exitArrows = list.length;
  }
  /* ---- the slalom's way through: arrows weaving the cones, a wave running along them (SLALOM_PATH) ---- */
  const weave = { n: 0, t: 0, at: [], mesh: null };
  {
    const Sp = K.SLALOM_PATH, S = G.slalom, x0 = S.x[0], xn = S.x[S.n - 1], step = S.n > 1 ? (xn - x0) / (S.n - 1) : 30, k = Math.PI / step;
    const zAt = x => S.z - Sp.amp * Math.cos(k * (x - x0));   // cone i passed at S.z - amp x (-1)^i: the side its ticks show (i odd +, even -)
    const list = [], end = xn + Sp.tail;
    for (let x = x0 - Sp.lead; x <= end; x += Sp.every) {
      const tz = Sp.amp * k * Math.sin(k * (x - x0)), l = Math.hypot(1, tz);
      list.push({ x, z: zAt(x), a: end - x, yaw: Math.atan2(-1 / l, -tz / l) });
    }
    const geo = keep(new THREE.PlaneGeometry(Sp.size[0], Sp.size[1]));
    geo.rotateX(-Math.PI / 2);
    const mat = keep(new THREE.MeshBasicMaterial({ map: keep(arrowTexture(THREE)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), cl = new THREE.Color(K.PAINT.slalom);
    list.forEach((p, i) => { e.set(0, p.yaw, 0); q.setFromEuler(e); at.set(p.x, K.PAINT_Y + 0.012, p.z); m4.compose(at, q, one); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, cl.clone().multiplyScalar(Sp.base)); });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    mesh.name = 'park:slalompath'; mesh.renderOrder = 2; mesh.frustumCulled = false;
    group.add(mesh);
    Object.assign(weave, { n: list.length, at: list.map(p => p.a), mesh, colour: cl, pts: list });
    info.slalomArrows = list.length;
  }
  /* ---- the guided goal's beam (LOOP.PARK.GUIDE): a column of light standing on the goal's target, built as the plates are ---- */
  const guide = { mesh: null, mat: null, t: 0, on: false, x: 0, z: 0 };
  if (G.exit) {
    const B = LOOP.PARK.GUIDE.BEAM, tex = keep(beamTexture(THREE));
    guide.mat = keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: true }));
    guide.mat.color.setHex(B.colour).multiplyScalar(B.gain);
    const g0 = new THREE.Group(); g0.name = 'park:guidebeam';
    for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(B.width, B.height)), guide.mat); m.position.y = B.height / 2; m.rotation.y = r; m.frustumCulled = false; m.renderOrder = 4; g0.add(m); }
    g0.visible = false; group.add(g0); guide.mesh = g0;
  }
  function guidePulse(dt) {
    if (!guide.mesh || !guide.on) return;
    const B = LOOP.PARK.GUIDE.BEAM;
    guide.t += dt > 0 && dt < 0.25 ? dt : 0;
    guide.mat.color.setHex(B.colour).multiplyScalar(B.gain * (0.75 + 0.25 * Math.sin(guide.t * 2 * Math.PI / B.pulse)));
  }
  /* the wave's light on an arrow d m before the arch at time t: crests run towards the arch at EXIT_PULSE.speed */
  const pulseAt = (a, t) => { const Pu = K.EXIT_PULSE, ph = ((a + t * Pu.speed) / Pu.wave) % 1, c = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2); return Pu.base + (Pu.peak - Pu.base) * Math.pow(c, Pu.sharp); };
  const tmpC = new THREE.Color();
  const wavePulse = (a, t) => { const Sp = K.SLALOM_PATH, ph = ((a + t * Sp.speed) / Sp.wave) % 1, c = 0.5 + 0.5 * Math.cos(ph * Math.PI * 2); return Sp.base + (Sp.peak - Sp.base) * Math.pow(c, Sp.sharp); };
  function pulse(dt) {
    if (weave.mesh) {
      weave.t += dt > 0 && dt < 0.25 ? dt : 0;
      for (let i = 0; i < weave.n; i++) { tmpC.copy(weave.colour).multiplyScalar(wavePulse(weave.at[i], weave.t)); weave.mesh.setColorAt(i, tmpC); }
      weave.mesh.instanceColor.needsUpdate = true;
    }
    if (!beacon.mesh) return;
    beacon.t += dt > 0 && dt < 0.25 ? dt : 0;
    for (let i = 0; i < beacon.n; i++) { tmpC.copy(beacon.colour).multiplyScalar(pulseAt(beacon.at[i], beacon.t)); beacon.mesh.setColorAt(i, tmpC); }
    beacon.mesh.instanceColor.needsUpdate = true;
  }

  /* ---- the lamps round the outside, and the pools of light ---- */
  const lights = [];
  if (dark) {
    const props = buildProps(THREE, o.theme, 3), list = [];
    const per = (x0, z0, x1, z1, nx, nz) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / K.LAMP_EVERY); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; list.push({ x: x0 + (x1 - x0) * t + nx * K.LAMP_BACK, z: z0 + (z1 - z0) * t + nz * K.LAMP_BACK, ry: Math.atan2(nx, nz) }); } };
    per(b.minX, b.minZ, b.maxX, b.minZ, 0, -1); per(b.maxX, b.minZ, b.maxX, b.maxZ, 1, 0); per(b.maxX, b.maxZ, b.minX, b.maxZ, 0, 1); per(b.minX, b.maxZ, b.minX, b.minZ, -1, 0);
    if (props.lamp) {
      const bodyM = keep(new THREE.MeshLambertMaterial({ vertexColors: true })), headM = keep(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 2.4 }));
      const body = new THREE.InstancedMesh(props.lamp.body, bodyM, list.length), head = new THREE.InstancedMesh(props.lamp.lit, headM, list.length);
      body.name = 'park:lamp'; head.name = 'park:lamphead'; body.frustumCulled = head.frustumCulled = false;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      list.forEach((l, j) => { e.set(0, l.ry, 0); q.setFromEuler(e); v.set(l.x, 0, l.z); m4.compose(v, q, one); body.setMatrixAt(j, m4); head.setMatrixAt(j, m4); });
      body.instanceMatrix.needsUpdate = head.instanceMatrix.needsUpdate = true;
      group.add(body, head); keep(props.lamp.body); keep(props.lamp.lit);
      info.lamps = list.length;
      for (const l of list) lights.push({ x: l.x + Math.sin(l.ry) * K.LAMP_HEAD[2], y: K.LAMP_HEAD[1], z: l.z + Math.cos(l.ry) * K.LAMP_HEAD[2], foot: { x: l.x - Math.sin(l.ry) * (K.LAMP_BACK + 5), z: l.z - Math.cos(l.ry) * (K.LAMP_BACK + 5) }, r: K.POOL.lamp });
    }
    for (const kind of Object.keys(props)) if (kind !== 'lamp') { if (props[kind].body) props[kind].body.dispose(); if (props[kind].lit) props[kind].lit.dispose(); }
    /* a pool on each place, as if lit from its own pillar */
    const E = G.eight, S = G.slalom, pools = lights.map(l => ({ x: l.foot.x, z: l.foot.z, r: l.r }));
    pools.push({ x: G.donut.x, z: G.donut.z, r: K.POOL.place }, { x: E.a.x, z: E.a.z, r: K.POOL.place }, { x: E.b.x, z: E.b.z, r: K.POOL.place }, { x: G.wall.x, z: G.wall.z, r: K.POOL.place }, { x: ground.start.x, z: ground.start.z, r: K.POOL.lamp * 1.3 });
    for (const g of G.gates) pools.push({ x: g.x, z: g.z, r: K.POOL.lamp * 1.4 });
    for (let i = 0; i < S.n; i += 2) pools.push({ x: S.x[i], z: S.z, r: K.POOL.lamp * 1.3 });
    if (G.ring) pools.push({ x: G.ring.x, z: G.ring.z, r: G.ring.out + 4 });
    if (G.trap) { const T = G.trap; pools.push({ x: T.x, z: T.z, r: K.POOL.lamp * 1.4 }); for (let z = T.from - 20; z > T.z + 20; z -= 55) pools.push({ x: T.x, z, r: K.POOL.lamp * 1.2 }); }
    const pp = [], uv = [];
    for (const p of pools) { const y = K.POOL.lift; for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pp.push(p.x + (u * 2 - 1) * p.r, y, p.z + (w * 2 - 1) * p.r); uv.push(u, w); } }
    const geo = keep(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const T = THREE.TSL, mat = keep(new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide }));
    const gain = K.POOL.gain[preset.name] || 0.04, fall = T.float(1).sub(T.uv().sub(0.5).length().mul(2)).max(0);
    mat.colorNode = T.vec3(K.POOL.colour[0] * gain, K.POOL.colour[1] * gain, K.POOL.colour[2] * gain).mul(fall.mul(fall));
    const mesh = new THREE.Mesh(geo, mat); mesh.name = 'park:pools'; mesh.renderOrder = 3; mesh.frustumCulled = false; group.add(mesh);
    info.pools = pools.length;
    /* and a light on top of every pillar and pier, for the flares */
    for (const s of solids) lights.push({ x: s.x, y: s.h + 0.3, z: s.z, r: 0 });
  }

  /* ---- per frame: a solid between the camera and the car fades ---- */
  let fadeOn = true;
  const sharedPlaces = [...new Set(solids.filter(q => q.shared).map(q => q.shared))];
  function update(dt, camera, pose) {
    pulse(dt);
    guidePulse(dt);
    const F = K.FADE, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, px = pose.x, py = (pose.y || 0) + 0.7, pz = pose.z;
    const dx = px - cx, dz = pz - cz, l2 = dx * dx + dz * dz || 1;
    for (const s of solids) {
      let want = 1;
      if (fadeOn) {
        const t = ((s.x - cx) * dx + (s.z - cz) * dz) / l2;
        if (t > -0.05 && t < 1.05) {
          const tc = t < 0 ? 0 : t > 1 ? 1 : t, d = Math.hypot(s.x - (cx + dx * tc), s.z - (cz + dz * tc));
          if (d < s.r + F.pad && cy + (py - cy) * tc < s.h + 0.5) want = F.to;
        }
      }
      if (s.opacity !== want) {
        const k = dt > 0 ? Math.min(1, dt / F.time) : 1;
        s.opacity += (want - s.opacity) * k; if (Math.abs(s.opacity - want) < 0.01) s.opacity = want;
        if (!s.shared) for (const m of s.mats) m.opacity = s.opacity;
      }
    }
    /* a place built as one mesh (the park twice the size's) fades with whichever of its solids is most in the way */
    if (sharedPlaces.length) for (const place of sharedPlaces) { let o = 1, mats = null; for (const q of solids) if (q.shared === place) { o = Math.min(o, q.opacity); mats = q.mats; } if (mats) for (const m of mats) m.opacity = o; }
  }
  /* the flares on the lamps and the pillars' tops, through the show's glows */
  function flares(glows, camera) {
    if (!dark || !glows) return;
    const F = K.FLARE, a = F.alpha[preset.name] || 0.7, cp = camera.position;
    for (const l of lights) { const d = Math.hypot(l.x - cp.x, l.z - cp.z); if (d < F.range) glows.add(l.x, l.y, l.z, F.size, F.colour[0], F.colour[1], F.colour[2], a * (1 - d / F.range * 0.5)); }
  }
  /* a place whose gold is won goes dim: its band and its paint */
  const state = { won: {} };
  function setWon(won) {
    const gold = id => !!won && won[id] >= 3;
    for (const bd of bands) bd.mat.color.setScalar(bd.gain * (gold(CHALLENGE_OF[bd.place]) ? K.WON_DIM : 1));
    const arr = colours.array;
    for (let i = 0; i < tag.length; i++) { const k = gold(places[tag[i]]) ? K.WON_DIM : 1; arr[i * 3] = base[i * 3] * k; arr[i * 3 + 1] = base[i * 3 + 1] * k; arr[i * 3 + 2] = base[i * 3 + 2] * k; }
    colours.needsUpdate = true;
    state.won = Object.assign({}, won || {});
  }
  return {
    group, update, flares, setWon, info, lights, state,
    solidsState: () => solids.map(s => ({ id: s.id, x: s.x, z: s.z, r: s.r, h: s.h, opacity: s.opacity })),
    bandsState: () => bands.map(bd => ({ place: bd.place, gain: bd.mat.color.r })),
    setFade(on) { fadeOn = !!on; },
    /* the guided goal's target, { x, z } or null (main.js parkGuide) */
    setGuide(t) { if (!guide.mesh) return; guide.on = !!t; guide.mesh.visible = !!t; if (t) { guide.x = t.x; guide.z = t.z; guide.mesh.position.set(t.x, 0, t.z); } },
    guideState: () => ({ on: guide.on, x: guide.x, z: guide.z }),
    beaconState: () => ({ n: beacon.n, t: beacon.t, at: beacon.at.slice(), pts: (beacon.pts || []).map(p => ({ x: p.x, z: p.z, yaw: p.yaw })), light: beacon.at.map(a => +pulseAt(a, beacon.t).toFixed(3)) }),
    dispose() { for (const d of disposables) if (d && d.dispose) d.dispose(); },
  };
}
