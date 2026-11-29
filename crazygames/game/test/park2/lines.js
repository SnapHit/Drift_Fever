/* THE LINES TO THE NEW PLACES (briefs/PARK-2.md measure 1), in the
   form of game/test/park/lines.js, each from the park's own start. No
   imports: the probes hand this to the page and to Node alike. P is
   PARK and P2 PARK2 (src/park/layout.js), H the hands' line makers,
   OLD the playground's own lines (game/test/park/lines.js). */
export function parkLines2(P, P2, H, OLD) {
  const { line, arc, join, smooth } = H;
  const S = P.START, R = P2.RING, T = P2.TRAP;
  const TAU = Math.PI * 2;
  const L = {};
  /* the big loop: north from the start through the first gate, between two of the cones, into the loop's lane at its east side heading north, then round it (anticlockwise on the plan), lap after lap, and off on a tangent to the south east */
  L.ring = (laps, rr) => {
    const r = rr || (R.r + R.out) / 2 + 0.8, n = laps || 1, a0 = 0.25, a1 = a0 - TAU * n;
    const at = a => [R.x + Math.cos(a) * r, R.z + Math.sin(a) * r];
    const e = at(a0), x = at(a1);
    return join(smooth([[S.x, S.z], [0, 50], [0, 20], [15, -40], [15, -75], [e[0] + 2, e[1] + 22, 1, 16], [e[0], e[1], 1]], 16), arc(R.x, R.z, r, a0, a1, true), line([x, [x[0] + 25, x[1] + 60]], false));
  };
  /* the speed trap: up the runway from its south end (or, with diag, round to the south west of the start and a 330 m diagonal across the open floor at the trap), flat out north through the trap, then a long left hander onto the open floor beyond */
  L.trap = (o) => {
    const q = Object.assign({ x: 0, diag: false }, o || {}), x = T.x + q.x;
    const run = q.diag ? [[S.x, S.z], [-14, 58, 0, 12], [-46, 62, 0, 14], [-62, 90, 0, 12], [-40, 88], [x + 4 - (x + 44) * 0.06, T.z + (88 - T.z) * 0.06], [x + 4, T.z], [x + 4 + (x + 44) * 0.12, T.z - (88 - T.z) * 0.12]] : [[S.x, S.z], [60, 86], [150, 88, 0, 20], [x - 4, T.from - 4, 0, 16], [x, T.from - 30], [x, T.z - 30]];
    return join(smooth(q.diag ? run : run.concat([[x - 20, T.z - 90, 0, 40], [x - 100, T.z - 95, 0, 30], [x - 140, T.z - 40]]), 12));
  };
  /* the grand tour on into the big loop: the playground's tour (the narrow gate, the wall, the donut pad, the first gate, the eight, the cones) and, still in the same chain, north from the cones into the loop's lane and once round it */
  L.tour2 = () => {
    const old = OLD.tour(), Sl = P.SLALOM, r = (R.r + R.out) / 2 + 0.8, cut = old.findIndex(p => p.z < Sl.z + 10 && p.x < 10);
    const a0 = Math.PI * 0.9, e = [R.x + Math.cos(a0) * r, R.z + Math.sin(a0) * r];
    return join(old.slice(0, cut > 0 ? cut : old.length), smooth([[old[cut > 0 ? cut : old.length - 1].x, old[cut > 0 ? cut : old.length - 1].z, 1], [-20, Sl.z + 4, 1], [-44, -92, 1, 14], [e[0], e[1], 1]], 14), arc(R.x, R.z, r, a0, a0 + TAU * 0.8, true), line([[R.x + Math.cos(a0 + TAU * 0.8) * r, R.z + Math.sin(a0 + TAU * 0.8) * r], [60, -120]], false));
  };
  return L;
}
