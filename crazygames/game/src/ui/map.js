/* THE CORNER MAP (briefs/NEW-PLAYER.md priority 2, ?map=1). A semi
   transparent map in a top corner, in every run and the stunt park: the
   track's road or the park's walls and places, the player's car as the
   clearest mark (an arrow the way it points), a rival and a ghost as
   smaller dots, and the next checkpoint (or the line, once every
   checkpoint of the lap is passed) as a short bar.

   Plain 2D canvas over the game, never three.js: the outline is drawn
   once per ground into its own canvas, and each frame only the marks'
   canvas is cleared and its few marks drawn. Placed by CSS (index.html,
   #map), clear of the score, the HUD buttons and the touch controls at
   390x844, 844x390, 800x450 and 1280x720 (game/test/newplay/map.js
   measures it). North is up: the map never turns, so the outline is
   never drawn again in a run. */
export const MAP = {
  PAD:          7,                           // px between the frame's edge and the drawing
  ROAD:         'rgba(215,220,232,0.55)',    // the road
  ROAD_PX:      3.2,                         // px, the road's line (its true width is a pixel or two at this scale)
  ROAD_MIN:     2.4,                         // px, at least, on a big track
  EDGE:         'rgba(235,240,255,0.5)',     // the park's walls
  PLACE:        'rgba(255,211,77,0.75)',     // the park's places: pillars, cones, the long wall
  PLAYER:       '#ffffff',                   // the player's arrow
  PLAYER_LINE:  'rgba(10,14,30,0.95)',       // round it, so it reads over the road
  PLAYER_PX:    7.5,                         // px from the arrow's centre to its nose
  RIVAL:        '#ff6a3c',                   // the rival's dot (the HUD's --rival)
  RIVAL_PX:     3.4,
  GHOST:        '#a8b8ff',                   // the ghost's dot: the ghost's pale blue, deepened so it reads apart from the road
  GHOST_PX:     2.6,
  CHECK:        '#ffd34d',                   // the next checkpoint's bar
  CHECK_PX:     3,                           // px thick
  CHECK_LEN:    1.6,                         // times the road's drawn width each side of the centre line
  DPR_MAX:      2,                           // the canvases' pixel ratio at most
  RUNWAY_PX:    2,                           // px, the park twice the size's runway at least (briefs/PARK-2.md)
  RUNWAY_ALPHA: 0.55,                        // and how strongly it is drawn, under the places' amber
};

export function createMap(root) {
  const el = document.createElement('div');
  el.id = 'map';
  el.hidden = true;
  el.innerHTML = '<canvas class="base"></canvas><canvas class="marks"></canvas>';
  root.appendChild(el);
  const base = el.querySelector('.base'), marks = el.querySelector('.marks');
  const bctx = base.getContext('2d'), mctx = marks.getContext('2d');
  let ground = null, fit = null, size = 0, dpr = 1, drawnFor = null, sized = false;
  window.addEventListener('resize', () => { sized = false; });   // the box CSS gives it is looked at again only when the screen changes, not every frame (reading it forces a layout)
  const S = { frames: 0, ms: 0 };   // for the probes: frames drawn and the time it took

  /* the square the ground is drawn in: metres to pixels, north up */
  function fitTo(g, px) {
    let b;
    if (g.kind === 'park' && g.bounds) b = g.bounds;
    else {
      b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
      for (const c of g.centre) { const w = (c.width || 12) / 2; b.minX = Math.min(b.minX, c.x - w); b.maxX = Math.max(b.maxX, c.x + w); b.minZ = Math.min(b.minZ, c.z - w); b.maxZ = Math.max(b.maxZ, c.z + w); }
    }
    const inner = px - 2 * MAP.PAD, k = inner / Math.max(1, b.maxX - b.minX, b.maxZ - b.minZ);
    const ox = MAP.PAD + (inner - (b.maxX - b.minX) * k) / 2, oz = MAP.PAD + (inner - (b.maxZ - b.minZ) * k) / 2;
    return { k, x: x => ox + (x - b.minX) * k, z: z => oz + (z - b.minZ) * k };
  }
  function drawBase() {
    const g = ground, px = size;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.clearRect(0, 0, px, px);
    fit = fitTo(g, px);
    bctx.lineCap = 'round'; bctx.lineJoin = 'round';
    if (g.kind === 'park') {
      /* the park: its walls, the round solids and the long wall as amber places, the cones as dots */
      bctx.strokeStyle = MAP.EDGE; bctx.lineWidth = 1.5;
      for (const w of g.walls) {
        if (w.place !== 'edge') continue;
        bctx.beginPath(); w.points.forEach((p, i) => (i ? bctx.lineTo(fit.x(p.x), fit.z(p.z)) : bctx.moveTo(fit.x(p.x), fit.z(p.z)))); bctx.stroke();
      }
      bctx.fillStyle = MAP.PLACE; bctx.strokeStyle = MAP.PLACE;
      for (const q of g.park.solids) { bctx.beginPath(); bctx.arc(fit.x(q.x), fit.z(q.z), Math.max(1.6, q.r * fit.k), 0, Math.PI * 2); bctx.fill(); }
      const W = g.park.wall; bctx.lineWidth = Math.max(2, W.half * 2 * fit.k);
      bctx.beginPath(); for (let k = 0; k <= 24; k++) { const a = W.a0 + (W.a1 - W.a0) * k / 24, x = W.x + Math.cos(a) * W.r, z = W.z + Math.sin(a) * W.r; if (k) bctx.lineTo(fit.x(x), fit.z(z)); else bctx.moveTo(fit.x(x), fit.z(z)); } bctx.stroke();
      for (const c of g.cones || []) { bctx.beginPath(); bctx.arc(fit.x(c.x), fit.z(c.z), 1.3, 0, Math.PI * 2); bctx.fill(); }
      /* the park twice the size (briefs/PARK-2.md, ?park=2): the runway up to the speed trap and a little past it (the big loop shows as its cones round its pillar) */
      const T = g.park.trap;
      if (T) { bctx.lineWidth = Math.max(MAP.RUNWAY_PX, T.lane * fit.k * 0.5); bctx.globalAlpha = MAP.RUNWAY_ALPHA; bctx.beginPath(); bctx.moveTo(fit.x(T.x), fit.z(T.from)); bctx.lineTo(fit.x(T.x), fit.z(T.z - 20)); bctx.stroke(); bctx.globalAlpha = 1; }
      /* the way out to the career (park/layout.js EXIT, 5 December 2026): its piers in white and a bar across them, so it can be found from anywhere in the park */
      const X = g.park.exit;
      if (X) { bctx.fillStyle = bctx.strokeStyle = '#ffffff'; for (const p of X.piers) { bctx.beginPath(); bctx.arc(fit.x(p.x), fit.z(p.z), Math.max(2.2, 2 * fit.k), 0, Math.PI * 2); bctx.fill(); } bctx.lineWidth = 2; bctx.beginPath(); bctx.moveTo(fit.x(X.piers[0].x), fit.z(X.piers[0].z)); bctx.lineTo(fit.x(X.piers[1].x), fit.z(X.piers[1].z)); bctx.stroke(); }
    } else {
      /* a track: the road along its centre line, closed for a circuit */
      const C = g.centre;
      bctx.strokeStyle = MAP.ROAD; bctx.lineWidth = Math.max(MAP.ROAD_MIN, Math.min(MAP.ROAD_PX, (C[0] && C[0].width || 12) * fit.k));
      bctx.beginPath();
      for (let i = 0; i < C.length; i++) { const x = fit.x(C[i].x), z = fit.z(C[i].z); if (i) bctx.lineTo(x, z); else bctx.moveTo(x, z); }
      if (g.kind === 'circuit') bctx.closePath();
      bctx.stroke();
    }
    drawnFor = g;
  }
  /* the canvases sized to the box CSS gave the map (it changes with the screen's shape) */
  function sizeTo() {
    if (sized) return false;
    sized = true;
    const px = Math.round(Math.min(el.clientWidth, el.clientHeight)), d = Math.min(MAP.DPR_MAX, window.devicePixelRatio || 1);
    if (px === size && d === dpr) return false;
    size = px; dpr = d;
    for (const c of [base, marks]) { c.width = Math.round(px * d); c.height = Math.round(px * d); c.style.width = px + 'px'; c.style.height = px + 'px'; }
    return true;
  }
  /* where along the track a checkpoint or the line is, as a point and the road's direction there */
  function alongPoint(g, s) {
    const C = g.centre, n = C.length, i0 = Math.round(s / 2), i = g.kind === 'circuit' ? ((i0 % n) + n) % n : Math.max(0, Math.min(n - 1, i0));
    const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)];
    return { x: C[i].x, z: C[i].z, dx: b.x - a.x, dz: b.z - a.z };
  }
  function nextCheck(g, p) {
    if (!p || g.kind === 'park' || !g.centre.length) return null;
    const line = g.startLine || 0, L = g.length, circuit = g.kind === 'circuit';
    const cps = (g.checkpoints || []).map(c => (circuit ? ((c - line) % L + L) % L : c)).sort((a, b) => a - b);
    if (p.finished) return null;
    if (p.nextCp < cps.length) return alongPoint(g, circuit ? (cps[p.nextCp] + line) % L : cps[p.nextCp]);
    return alongPoint(g, circuit ? line : (g.finish ? g.finish.along : L - 2));
  }
  function dot(x, z, r, fill) { mctx.beginPath(); mctx.arc(fit.x(x), fit.z(z), r, 0, Math.PI * 2); mctx.fillStyle = fill; mctx.fill(); }

  return {
    el, stats: S,
    /* a new ground: the outline is drawn the next frame it is shown */
    setGround(g) { ground = g && g.centre && (g.centre.length || g.kind === 'park') ? g : null; drawnFor = null; sized = false; el.hidden = !ground; },   // shown with the HUD it sits in
    /* every frame it shows: pose (the player's car, drawn), progress (a run's), ghost and rival poses or null */
    update(pose, progress, ghost, rival, others) {
      if (el.hidden || !ground) return;
      const t0 = performance.now();
      if (sizeTo() || drawnFor !== ground) drawBase();
      const px = size;
      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mctx.clearRect(0, 0, px, px);
      const cp = nextCheck(ground, progress);
      if (cp) {
        const len = Math.hypot(cp.dx, cp.dz) || 1, nx = -cp.dz / len, nz = cp.dx / len, half = MAP.ROAD_PX * MAP.CHECK_LEN;
        const x = fit.x(cp.x), z = fit.z(cp.z);
        mctx.strokeStyle = MAP.CHECK; mctx.lineWidth = MAP.CHECK_PX; mctx.lineCap = 'round';
        mctx.beginPath(); mctx.moveTo(x - nx * half, z - nz * half); mctx.lineTo(x + nx * half, z + nz * half); mctx.stroke();
      }
      if (ghost) dot(ghost.x, ghost.z, MAP.GHOST_PX, MAP.GHOST);
      if (rival) { dot(rival.x, rival.z, MAP.RIVAL_PX + 1.2, MAP.PLAYER_LINE); dot(rival.x, rival.z, MAP.RIVAL_PX, MAP.RIVAL); }
      /* the live park's other cars (briefs/PARK-LIVE.md): a dot each in its own paint, a muted one dim */
      if (others) for (const o of others) { dot(o.x, o.z, MAP.RIVAL_PX + 1.2, MAP.PLAYER_LINE); dot(o.x, o.z, MAP.RIVAL_PX, o.muted ? 'rgba(160,160,170,0.7)' : o.colour || MAP.RIVAL); }
      /* the player: an arrow the way the car points (forward is -sin yaw, -cos yaw in x and z; z is down the map) */
      const x = fit.x(pose.x), z = fit.z(pose.z), fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw), r = MAP.PLAYER_PX;
      mctx.beginPath();
      mctx.moveTo(x + fx * r, z + fz * r);
      mctx.lineTo(x - fx * r * 0.7 - fz * r * 0.62, z - fz * r * 0.7 + fx * r * 0.62);
      mctx.lineTo(x - fx * r * 0.35, z - fz * r * 0.35);
      mctx.lineTo(x - fx * r * 0.7 + fz * r * 0.62, z - fz * r * 0.7 - fx * r * 0.62);
      mctx.closePath();
      mctx.lineJoin = 'round'; mctx.lineWidth = 2.4; mctx.strokeStyle = MAP.PLAYER_LINE; mctx.stroke();
      mctx.fillStyle = MAP.PLAYER; mctx.fill();
      S.frames++; S.ms += performance.now() - t0;
    },
    /* for the probes: where a point of the world is on the map, in page pixels */
    toPage(x, z) { const r = el.getBoundingClientRect(), b = el.clientLeft; return fit ? { x: r.left + b + fit.x(x), y: r.top + el.clientTop + fit.z(z) } : null; },
  };
}
