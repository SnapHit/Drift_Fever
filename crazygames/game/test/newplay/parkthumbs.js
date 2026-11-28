/* A STRANGER'S THUMBS IN THE STUNT PARK (briefs/NEW-PLAYER.md, measure
   2). Scripted hands for someone who has never seen the game, dropped
   in the park: the same personality as first/thumbs.js on a track (late,
   bang-bang presses past a deadband, over-long and now and then cut
   short, hands frozen a moment by a wall, DRIFT / BRAKE alone when
   unsure, the prompts read and then done), with a phone's or a
   keyboard's Easy inputs (left, right, DRIFT / BRAKE; the car drives
   itself).

   There is no road in the park, so the stranger goes to the places: the
   gate ahead first, then the others in an order drawn from the seed,
   each as a short path of points (round a pillar, along the cones,
   round the inside of the long wall, through a gate), steering for the
   next point the way thumbs.js steers for the road ahead. Where the
   place asks for a slide they try one now and then: DRIFT held with the
   button of the way the path turns, for a stranger's length of time.
   A place not reached in PLACE_GIVE_UP seconds is left for the next.
   Nothing here reads the physics beyond what a player sees: the car's
   place, heading and speed, the places, the prompt.

   One self-contained function, so the page can be handed its source.
   makeParkThumbs(park, seed, opts) -> { frame(world, ctx) -> { left, right, hb }, P, log };
   ctx: { prompt }. opts.slider: the pedals' slider (?pads=2) instead of
   buttons: frame then also returns steer (-1..1) and go (0 or 1), see
   first2/ and pads.js. */
export function makeParkThumbs(park, seed, opts) {
  const o = opts || {};
  const T = {
    REACT: [0.18, 0.32], LEAD: [0.1, 0.3], DEAD: [4, 9], RELEASE: [0.2, 0.5], MIN_HOLD: [0.08, 0.16], LINGER: [0.04, 0.2], SHORT: [0.1, 0.3],
    WALL_FREEZE: [0.25, 0.6],
    REACH: 9,                    // m from a point that counts as there
    PLACE_GIVE_UP: 40,           // s
    SLIDE_TRY: [0.35, 0.8],      // chance a slide is tried at each chance in a place that asks for one
    SLIDE_HOLD: [0.5, 2.8],      // s DRIFT is held
    SLIDE_GAP: [0.6, 2.2],       // s between chances
    UNSURE: [0.1, 0.35],         // chance, when a solid is close ahead and the car is quick, of DRIFT / BRAKE alone
    UNSURE_HOLD: [0.2, 0.7],
    UNSURE_FAST: 20,             // m/s
    UNSURE_NEAR: 16,             // m
    READ: [0.5, 1.2],
    BRAKE_PROMPT: 0.75,
    CIRCLE_R: [13, 19],          // m round a pillar
    LAPS: [1.2, 2.5],            // turns round the donut pillar
  };
  let s = (seed >>> 0) || 1;
  const rnd = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const U = r => r[0] + (r[1] - r[0]) * rnd();
  const P = { react: U(T.REACT), lead: U(T.LEAD), dead: U(T.DEAD), release: U(T.RELEASE), minHold: U(T.MIN_HOLD), linger: U(T.LINGER), short: U(T.SHORT), wallFreeze: U(T.WALL_FREEZE), slideTry: U(T.SLIDE_TRY), unsure: U(T.UNSURE), read: U(T.READ) };
  const DT = 1 / 60, lag = Math.max(1, Math.round(P.react / DT));
  const seen = new Float64Array(lag + 7);
  let head = 0, frames = 0;
  const out = { left: 0, right: 0, hb: 0, steer: 0, go: 1 };
  const log = { presses: 0, slides: 0, unsure: 0, places: [], gaveUp: 0, promptSlides: 0, promptBrakes: 0, freezes: 0 };

  /* ---- the places as paths of points [x, z, turn] (turn: -1 left, 1 right, 0 none: the way a slide there goes) ---- */
  const circle = (cx, cz, r, from, turns, dir) => {
    /* dir 1: clockwise seen from above (x right, z down the plan) is a right turn for a car going round */
    const pts = [], n = Math.max(6, Math.round(turns * 12));
    for (let k = 1; k <= n; k++) { const a = from + dir * k / 12 * Math.PI * 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, dir]); }
    return pts;
  };
  function pathFor(name, car) {
    const D = park.donut, E = park.eight, W = park.wall, S = park.slalom;
    const dirAround = () => (rnd() < 0.5 ? 1 : -1);
    if (name === 'donut' || name === 'eight-a' || name === 'eight-b') {
      const c = name === 'donut' ? D : name === 'eight-a' ? E.a : E.b, r = U(T.CIRCLE_R), dir = dirAround();
      const from = Math.atan2(car.z - c.z, car.x - c.x);
      return circle(c.x, c.z, r, from, name === 'donut' ? U(T.LAPS) : 1.1, dir).map((p, i) => (i === 0 ? [c.x + Math.cos(from) * r, c.z + Math.sin(from) * r, 0] : p));
    }
    if (name === 'eight') {
      const dir = dirAround(), r = 16;
      return [[E.a.x, E.a.z + r * dir, 0], ...circle(E.a.x, E.a.z, r, Math.PI / 2 * dir, 0.75, -dir), ...circle(E.b.x, E.b.z, r, Math.PI + Math.PI / 2 * dir, 0.75, dir), [E.a.x + 23, E.a.z, 0]];
    }
    if (name === 'slalom') {
      const east = car.x < 0, xs = S.x.slice(), side = rnd() < 0.5 ? 1 : -1;
      if (!east) xs.reverse();
      const pts = [[xs[0] + (east ? -25 : 25), S.z + 7 * side, 0]];
      xs.forEach((x, i) => { const sd = (i % 2 ? -1 : 1) * side; pts.push([x, S.z + 7 * sd, east ? -sd : sd]); });   // heading east the +z side is the right hand one, so from it the next point is a left turn; heading west the other way
      pts.push([xs[xs.length - 1] + (east ? 25 : -25), S.z, 0]);
      return pts;
    }
    if (name === 'wall') {
      const r = W.r - W.half - U([5, 9]), up = rnd() < 0.5, a0 = up ? W.a0 + 0.1 : W.a1 - 0.1, a1 = up ? W.a1 - 0.1 : W.a0 + 0.1, n = 12, pts = [];
      const turn = up ? 1 : -1;   // the angle growing is clockwise on the plan, a right turn
      pts.push([W.x + Math.cos(a0) * (r + 6), W.z + Math.sin(a0) * (r + 6), 0]);
      for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; pts.push([W.x + Math.cos(a) * r, W.z + Math.sin(a) * r, k ? turn : 0]); }
      return pts;
    }
    const g = park.gates.find(q => 'gate-' + q.id === name);
    if (g) {
      const ax = g.along === 'z' ? 0 : 1, az = g.along === 'z' ? 1 : 0, back = (g.along === 'z' ? car.z - g.z : car.x - g.x) >= 0 ? 1 : -1;
      return [[g.x + ax * 22 * back, g.z + az * 22 * back, 0], [g.x, g.z, 0], [g.x - ax * 22 * back, g.z - az * 22 * back, 0]];
    }
    return [];
  }
  const PLACES = ['donut', 'eight', 'slalom', 'wall', 'gate-b', 'eight-a', 'gate-a'];
  let order = ['gate-a'];
  function nextPlace(car) {
    if (!order.length) { order = PLACES.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } }
    const name = order.shift();
    log.places.push(name);
    return { name, pts: pathFor(name, car), i: 0, t: 0, best: Infinity };
  }
  const st = { side: 0, since: 0, cut: -1, lingerT: -1, freeze: 0, slide: null, unsure: null, place: null, gap: 0.5, prompt: null, promptT: 0, promptSeen: {}, lastTouch: false };
  function press(side) { if (st.side !== side) { st.side = side; st.since = 0; st.lingerT = -1; st.cut = rnd() < P.short ? 0.05 + rnd() * 0.07 : -1; if (side) log.presses++; } }
  function bearing(car, x, z) {
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw), lx = -Math.cos(car.yaw), lz = Math.sin(car.yaw), dx = x - car.x, dz = z - car.z;
    return -Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * 180 / Math.PI;
  }
  /* a solid close ahead: the park's edge or a round solid within UNSURE_NEAR along the nose */
  function nearAhead(car, B) {
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw);
    for (let d = 4; d <= T.UNSURE_NEAR; d += 4) {
      const x = car.x + fx * d, z = car.z + fz * d;
      if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return true;
      for (const q of park.solids) if (Math.hypot(x - q.x, z - q.z) < q.r + 2) return true;
    }
    return false;
  }
  function steer(e) {
    const want = Math.abs(e) > P.dead ? (e > 0 ? 1 : -1) : 0;
    if (st.side === 0) { if (want) press(want); return; }
    if (st.cut > 0 && st.since >= st.cut) { press(0); return; }
    if (st.since < P.minHold) return;
    if (want === -st.side) { press(0); return; }
    const back = e * st.side < P.dead * P.release;
    if (back) { if (st.lingerT < 0) st.lingerT = 0; else st.lingerT += DT; if (st.lingerT >= P.linger) press(0); }
    else st.lingerT = -1;
  }
  function frame(world, ctx) {
    frames++;
    const car = world.car;
    out.left = 0; out.right = 0; out.hb = 0;
    if (!st.place) st.place = nextPlace(car);
    const pl = st.place;
    pl.t += DT;
    /* the next point: reached, or passed (getting further after being close) */
    let tgt = pl.pts[pl.i];
    while (tgt) {
      const d = Math.hypot(tgt[0] - car.x, tgt[1] - car.z);
      if (d < T.REACH || (pl.best < 16 && d > pl.best + 4)) { pl.i++; pl.best = Infinity; tgt = pl.pts[pl.i]; continue; }
      pl.best = Math.min(pl.best, d); break;
    }
    if (!tgt || pl.t > T.PLACE_GIVE_UP) { if (tgt) log.gaveUp++; st.place = nextPlace(car); return frame2(world, ctx, st.place.pts[0]); }
    return frame2(world, ctx, tgt);
  }
  function frame2(world, ctx, tgt) {
    const car = world.car;
    if (ctx.prompt !== st.prompt) { st.prompt = ctx.prompt; st.promptT = 0; } else st.promptT += DT;
    seen[head] = tgt ? bearing(car, tgt[0], tgt[1]) : 0;
    const back = j => seen[((head - j) % seen.length + seen.length) % seen.length];
    const e = frames > lag + 6 ? back(lag) + P.lead * (back(lag) - back(lag + 6)) * 10 : 0;
    head = (head + 1) % seen.length;
    if (world.touching && !st.lastTouch) { st.freeze = P.wallFreeze; log.freezes++; }
    st.lastTouch = !!world.touching;
    /* the prompts say what to do */
    if (ctx.prompt === 'drift' && st.promptT >= P.read && !st.promptSeen.drift && !st.slide) { st.promptSeen.drift = true; log.promptSlides++; st.slide = { dir: e >= 0 ? 1 : -1, left: U(T.SLIDE_HOLD) }; }
    if (ctx.prompt === 'brake' && st.promptT >= P.read && !st.promptSeen.brake) { st.promptSeen.brake = true; if (rnd() < T.BRAKE_PROMPT) { st.unsure = { left: U(T.UNSURE_HOLD) }; log.promptBrakes++; } }
    /* a slide where the place turns, now and then */
    st.gap -= DT;
    if (!st.slide && !st.unsure && tgt && tgt[2] && st.gap <= 0) { st.gap = U(T.SLIDE_GAP); if (rnd() < P.slideTry) { st.slide = { dir: tgt[2], left: U(T.SLIDE_HOLD) }; log.slides++; } }
    /* unsure: something solid close ahead at speed */
    if (!st.slide && !st.unsure && car.speed > T.UNSURE_FAST && nearAhead(car, world.ground ? world.ground.bounds : { minX: -150, maxX: 150, minZ: -100, maxZ: 100 }) && rnd() < P.unsure * DT * 3) { st.unsure = { left: U(T.UNSURE_HOLD) }; log.unsure++; }
    if (st.freeze > 0) {
      st.freeze -= DT;
      if (st.slide) { out.hb = 1; st.slide.left -= DT; if (st.slide.left <= 0) st.slide = null; }
      if (st.unsure) { out.hb = 1; st.unsure.left -= DT; if (st.unsure.left <= 0) st.unsure = null; }
    } else if (st.unsure) { press(0); out.hb = 1; st.unsure.left -= DT; if (st.unsure.left <= 0) st.unsure = null; }
    else if (st.slide) { press(st.slide.dir); out.hb = 1; st.slide.left -= DT; if (st.slide.left <= 0) st.slide = null; }
    else if (!st.going && car.speed < 1) { if (frames / 60 >= P.read) { press(e >= 0 ? 1 : -1); st.going = true; } }   // the car waits on the line until a button is pressed: the stranger reads the steer prompt, then presses one
    else steer(e);
    if (car.speed > 1) st.going = true;
    if (st.side < 0) out.left = 1; else if (st.side > 0) out.right = 1;
    out.steer = st.side;
    st.since += DT;
    return out;
  }
  return { frame, P, log };
}
