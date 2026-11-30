/* A STRANGER'S THUMBS IN THE STUNT PARK, ON THE SLIDER AND THE PEDALS
   (briefs/PARK-2.md measure 3). The park stranger of
   game/test/newplay/parkthumbs.js (goes to the places, in an order
   drawn from the seed, as short paths of points; tries a slide where a
   place turns; unsure when something solid is close ahead at speed;
   reads the prompts, then does them) with the slider stranger's thumb
   and feet of game/test/newplay/slider.js, as the game now ships on a
   phone:
   - the thumb wants a place on the slider in proportion to how far the
     car points off the next point (full at FULL_AT degrees, nothing in
     a deadband) and gets there as a spring that overshoots;
   - now and then it lets go of the slider, and lands again a little
     off; once pointing right again with the thumb well out it often
     lets go to let the knob spring back;
   - a wall touch freezes it where it is;
   - GO is held from when the stranger has read the screen, lifted when
     unsure (something solid close ahead at speed), and now and then
     BRAKE is pressed instead;
   - a slide: BRAKE held with the slider pushed the way the place turns,
     only as far as a stranger pushes.
   Nothing here reads the physics beyond what a player sees: the car's
   place, heading and speed, the places, the prompt. The park twice the
   size's two new places are on the stranger's list when the park has
   them.

   One self-contained function, so the page can be handed its source.
   makeParkSlider(park, seed, opts) -> { frame(world, ctx) -> { steer, touch, go, hb }, P, log }; ctx: { prompt }. */
export function makeParkSlider(park, seed, opts) {
  const T = {
    REACT: [0.18, 0.32], LEAD: [0.1, 0.3],
    DEAD: [2, 5], FULL_AT: [10, 22], THUMB_HZ: [1.6, 2.6], THUMB_DAMP: [0.35, 0.6],
    LETGO: [0.03, 0.15], LETGO_T: [0.2, 0.7], LAND: [0.1, 0.35], CENTRE_LETGO: [0.3, 0.7], CENTRE_FROM: 0.3,
    WALL_FREEZE: [0.25, 0.6],
    REACH: 9, PLACE_GIVE_UP: 40,
    SLIDE_TRY: [0.35, 0.8], SLIDE_HOLD: [0.5, 2.8], SLIDE_GAP: [0.6, 2.2], SLIDE_PUSH: [0.45, 1.0],
    UNSURE: [0.1, 0.35], UNSURE_HOLD: [0.2, 0.7], UNSURE_FAST: 20, UNSURE_NEAR: 16, LIFT_SHARE: 0.7, LIFT_HOLD: [0.3, 1.0],
    READ: [0.5, 1.2], BRAKE_PROMPT: 0.75,
    CIRCLE_R: [13, 19], LAPS: [1.2, 2.5],
  };
  let s = (seed >>> 0) || 1;
  const rnd = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const U = r => r[0] + (r[1] - r[0]) * rnd();
  const P = { react: U(T.REACT), lead: U(T.LEAD), dead: U(T.DEAD), full: U(T.FULL_AT), hz: U(T.THUMB_HZ), damp: U(T.THUMB_DAMP), letgo: U(T.LETGO), land: U(T.LAND), centre: U(T.CENTRE_LETGO), wallFreeze: U(T.WALL_FREEZE), slideTry: U(T.SLIDE_TRY), unsure: U(T.UNSURE), read: U(T.READ) };
  const DT = 1 / 60, lag = Math.max(1, Math.round(P.react / DT)), w = 2 * Math.PI * P.hz;
  const seen = new Float64Array(lag + 7);
  let head = 0, frames = 0;
  const out = { steer: 0, touch: false, go: 0, hb: 0 };
  const log = { slides: 0, unsure: 0, lifts: 0, letgos: 0, centres: 0, places: [], gaveUp: 0, promptSlides: 0, promptBrakes: 0, freezes: 0 };

  const circle = (cx, cz, r, from, turns, dir) => { const pts = [], n = Math.max(6, Math.round(turns * 12)); for (let k = 1; k <= n; k++) { const a = from + dir * k / 12 * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, dir]); } return pts; };
  function pathFor(name, car) {
    const D = park.donut, E = park.eight, W = park.wall, S = park.slalom;
    const dirAround = () => (rnd() < 0.5 ? 1 : -1);
    if (name === 'donut' || name === 'eight-a' || name === 'eight-b' || name === 'ring') {
      const c = name === 'donut' ? D : name === 'eight-a' ? E.a : name === 'eight-b' ? E.b : park.ring, r = name === 'ring' ? (park.ring.r + park.ring.out) / 2 + U([-3, 3]) : U(T.CIRCLE_R), dir = dirAround();
      const from = Math.atan2(car.z - c.z, car.x - c.x);
      return circle(c.x, c.z, r, from, name === 'donut' || name === 'ring' ? U(T.LAPS) : 1.1, dir).map((p, i) => (i === 0 ? [c.x + Math.cos(from) * r, c.z + Math.sin(from) * r, 0] : p));
    }
    if (name === 'eight') { const dir = dirAround(), r = 16; return [[E.a.x, E.a.z + r * dir, 0], ...circle(E.a.x, E.a.z, r, Math.PI / 2 * dir, 0.75, -dir), ...circle(E.b.x, E.b.z, r, Math.PI + Math.PI / 2 * dir, 0.75, dir), [E.a.x + 23, E.a.z, 0]]; }
    if (name === 'slalom') {
      const east = car.x < 0, xs = S.x.slice(), side = rnd() < 0.5 ? 1 : -1;
      if (!east) xs.reverse();
      const pts = [[xs[0] + (east ? -25 : 25), S.z + 7 * side, 0]];
      xs.forEach((x, i) => { const sd = (i % 2 ? -1 : 1) * side; pts.push([x, S.z + 7 * sd, east ? -sd : sd]); });
      pts.push([xs[xs.length - 1] + (east ? 25 : -25), S.z, 0]);
      return pts;
    }
    if (name === 'wall') {
      const r = W.r - W.half - U([5, 9]), up = rnd() < 0.5, a0 = up ? W.a0 + 0.1 : W.a1 - 0.1, a1 = up ? W.a1 - 0.1 : W.a0 + 0.1, n = 12, pts = [], turn = up ? 1 : -1;
      pts.push([W.x + Math.cos(a0) * (r + 6), W.z + Math.sin(a0) * (r + 6), 0]);
      for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; pts.push([W.x + Math.cos(a) * r, W.z + Math.sin(a) * r, k ? turn : 0]); }
      return pts;
    }
    if (name === 'trap') { const R = park.trap; return [[R.x, R.from - 6, 0], [R.x, R.z + 40, 0], [R.x, R.z, 0], [R.x, R.z - 40, 0]]; }   // up the runway from its south end and through
    const g = park.gates.find(q => 'gate-' + q.id === name);
    if (g) { const ax = g.along === 'z' ? 0 : 1, az = g.along === 'z' ? 1 : 0, back = (g.along === 'z' ? car.z - g.z : car.x - g.x) >= 0 ? 1 : -1; return [[g.x + ax * 22 * back, g.z + az * 22 * back, 0], [g.x, g.z, 0], [g.x - ax * 22 * back, g.z - az * 22 * back, 0]]; }
    return [];
  }
  const PLACES = ['donut', 'eight', 'slalom', 'wall', 'gate-b', 'eight-a', 'gate-a'].concat(park.ring ? ['ring'] : [], park.trap ? ['trap'] : []);
  let order = ['gate-a'];
  function nextPlace(car) {
    if (!order.length) { order = PLACES.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const name = order.shift(); log.places.push(name);
    return { name, pts: pathFor(name, car), i: 0, t: 0, best: Infinity };
  }
  const st = { x: 0, v: 0, on: true, offT: 0, landed: false, centreAsked: false, freeze: 0, slide: null, unsure: null, lift: null, place: null, gap: 0.5, prompt: null, promptT: 0, promptSeen: {}, lastTouch: false };
  function bearing(car, x, z) { const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw), lx = -Math.cos(car.yaw), lz = Math.sin(car.yaw), dx = x - car.x, dz = z - car.z; return -Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * 180 / Math.PI; }
  function nearAhead(car, B) {
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    for (let d = 4; d <= T.UNSURE_NEAR; d += 4) { const x = car.x + fx * d, z = car.z + fz * d; if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return true; for (const q of park.solids) if (Math.hypot(x - q.x, z - q.z) < q.r + 2) return true; }
    return false;
  }
  function thumbTo(want) { const a = w * w * (want - st.x) - 2 * P.damp * w * st.v; st.v += a * DT; st.x += st.v * DT; if (st.x > 1) { st.x = 1; st.v = Math.min(0, st.v); } else if (st.x < -1) { st.x = -1; st.v = Math.max(0, st.v); } }
  function frame(world, ctx) {
    frames++;
    const car = world.car;
    if (!st.place) st.place = nextPlace(car);
    let pl = st.place; pl.t += DT;
    let tgt = pl.pts[pl.i];
    while (tgt) { const d = Math.hypot(tgt[0] - car.x, tgt[1] - car.z); if (d < T.REACH || (pl.best < 16 && d > pl.best + 4)) { pl.i++; pl.best = Infinity; tgt = pl.pts[pl.i]; continue; } pl.best = Math.min(pl.best, d); break; }
    if (!tgt || pl.t > T.PLACE_GIVE_UP) { if (tgt) log.gaveUp++; st.place = pl = nextPlace(car); tgt = pl.pts[0]; }
    out.hb = 0;
    if (ctx.prompt !== st.prompt) { st.prompt = ctx.prompt; st.promptT = 0; } else st.promptT += DT;
    seen[head] = tgt ? bearing(car, tgt[0], tgt[1]) : 0;
    const back = j => seen[((head - j) % seen.length + seen.length) % seen.length];
    const e = frames > lag + 6 ? back(lag) + P.lead * (back(lag) - back(lag + 6)) * 10 : 0;
    head = (head + 1) % seen.length;
    if (world.touching && !st.lastTouch) { st.freeze = P.wallFreeze; log.freezes++; }
    st.lastTouch = !!world.touching;
    if (ctx.prompt === 'drift' && st.promptT >= P.read && !st.promptSeen.drift && !st.slide) { st.promptSeen.drift = true; log.promptSlides++; st.slide = { dir: e >= 0 ? 1 : -1, left: U(T.SLIDE_HOLD), push: U(T.SLIDE_PUSH) }; }
    if (ctx.prompt === 'brake' && st.promptT >= P.read && !st.promptSeen.brake) { st.promptSeen.brake = true; if (rnd() < T.BRAKE_PROMPT) { st.unsure = { left: U(T.UNSURE_HOLD) }; log.promptBrakes++; } }
    st.gap -= DT;
    if (!st.slide && !st.unsure && !st.lift && tgt && tgt[2] && st.gap <= 0) { st.gap = U(T.SLIDE_GAP); if (rnd() < P.slideTry) { st.slide = { dir: tgt[2], left: U(T.SLIDE_HOLD), push: U(T.SLIDE_PUSH) }; log.slides++; } }
    if (!st.slide && !st.unsure && !st.lift && car.speed > T.UNSURE_FAST && nearAhead(car, world.ground ? world.ground.bounds : park.bounds) && rnd() < P.unsure * DT * 3) { if (rnd() < T.LIFT_SHARE) { st.lift = { left: U(T.LIFT_HOLD) }; log.lifts++; } else { st.unsure = { left: U(T.UNSURE_HOLD) }; log.unsure++; } }
    if (st.on && st.freeze <= 0 && !st.slide && rnd() < P.letgo * DT) { st.on = false; st.offT = U(T.LETGO_T); log.letgos++; }
    if (!st.on) { st.offT -= DT; if (st.offT <= 0) { st.on = true; st.landed = true; } }
    let want = Math.abs(e) > P.dead ? Math.max(-1, Math.min(1, e / P.full)) : 0;
    if (want === 0 && st.on && st.freeze <= 0 && !st.slide && !st.unsure && Math.abs(st.x) > T.CENTRE_FROM) { if (!st.centreAsked) { st.centreAsked = true; if (rnd() < P.centre) { st.on = false; st.offT = U(T.LETGO_T); log.centres++; } } }
    else if (want !== 0) st.centreAsked = false;
    if (st.slide) { want = st.slide.dir * st.slide.push; out.hb = 1; st.slide.left -= DT; if (st.slide.left <= 0) st.slide = null; }
    else if (st.unsure) { out.hb = 1; want = 0; st.unsure.left -= DT; if (st.unsure.left <= 0) st.unsure = null; }
    if (st.freeze > 0) st.freeze -= DT;
    else if (st.on) { if (st.landed) { st.landed = false; st.x = Math.max(-1, Math.min(1, want + (rnd() * 2 - 1) * P.land)); st.v = 0; } thumbTo(want); }
    else { st.x = 0; st.v = 0; }
    out.go = frames / 60 >= P.read ? 1 : 0;   // GO once the screen has been read
    if (st.unsure) out.go = 0;                // BRAKE alone, never with GO
    if (st.lift) { out.go = 0; st.lift.left -= DT; if (st.lift.left <= 0) st.lift = null; }
    out.touch = st.on;
    out.steer = Math.round(st.x * 1000) / 1000;
    return out;
  }
  return { frame, P, log };
}
