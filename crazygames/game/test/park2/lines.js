/* THE LINES TO THE NEW PLACES (briefs/PARK-2.md measure 1), in the
   form of game/test/park/lines.js, each from the park's own start. No
   imports: the probes hand this to the page and to Node alike. P is
   PARK and P2 PARK2 (src/park/layout.js), H the hands' line makers. */
export function parkLines2(P, P2, H) {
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
  return L;
}
