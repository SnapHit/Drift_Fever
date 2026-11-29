/* THE LINES TO THE NEW PLACES (briefs/PARK-2.md measure 1), in the
   form of game/test/park/lines.js, each from the park's own start. No
   imports: the probes hand this to the page and to Node alike. P is
   PARK and P2 PARK2 (src/park/layout.js), H the hands' line makers. */
export function parkLines2(P, P2, H) {
  const { line, arc, join, smooth } = H;
  const S = P.START, R = P2.RING, T = P2.TRAP;
  const TAU = Math.PI * 2;
  const L = {};
  /* the big loop: east along the south of the eight, into the loop's lane from its south west, then round it anticlockwise on the plan (a left turn), lap after lap, off on a tangent */
  L.ring = (laps, rr) => {
    const r = rr || (R.r + R.out) / 2 + 1, a0 = Math.PI * 0.75;
    const enter = [R.x + Math.cos(a0) * r, R.z + Math.sin(a0) * r];
    return join(smooth([[S.x, S.z], [60, 74], [120, 70], [enter[0] - 8, enter[1] + 10, 0, 18], [enter[0], enter[1], 1]], 22), arc(R.x, R.z, r, a0, a0 - TAU * (laps || 1), true), line([[R.x + Math.cos(a0 - TAU * (laps || 1)) * r, R.z + Math.sin(a0 - TAU * (laps || 1)) * r], [R.x - 70, R.z + 100]], false));
  };
  /* the speed trap: round to the west end of the runway, then flat out east through the trap, then a long right hander on the open floor beyond */
  L.trap = () => join(smooth([[S.x, S.z], [-40, 96], [-120, 104, 0, 16], [T.from + 4, T.z, 0, 14], [T.x - 40, T.z], [T.x + 60, T.z], [T.x + 150, T.z - 20, 0, 40], [T.x + 140, 60, 0, 30], [T.x + 60, 70]], 12));
  return L;
}
