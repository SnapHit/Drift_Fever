/* A STRANGER'S THUMB ON THE SLIDER (briefs/NEW-PLAYER.md, priority 3
   and measure 4). The same stranger as first/thumbs.js (what they see
   reaches the thumb late, they judge the road a little ahead, they press
   DRIFT / BRAKE when unsure, the prompts are read and then done, a slide
   is tried in a corner too early or too late), but steering by the
   pedals' slider and driving with GO:
   - the thumb wants a place on the slider in proportion to how far the
     car points off the road ahead (full at FULL_AT degrees), nothing
     inside a deadband;
   - it gets there as a thumb does, a spring that overshoots and comes
     back (THUMB_HZ, THUMB_DAMP), so every move is late and too far;
   - now and then it lets go of the slider altogether for a moment
     (LETGO), and lands again a little off where it meant to (LAND);
     and once the car points right again with the thumb well out, it
     often lets go to centre the knob rather than sliding it back
     (CENTRE_LETGO), as a thumb does when the knob springs back;
   - a wall touch freezes it where it is;
   - GO is held most of the time, from when the GO prompt has been
     read; coming into a corner fast it is lifted when unsure (LIFT),
     and now and then BRAKE / DRIFT is pressed instead, as on the buttons;
   - a slide: BRAKE / DRIFT held with the slider pushed the corner's way,
     but only as far as a stranger pushes (SLIDE_PUSH), then steering by
     the nose again.
   Nothing here reads the physics beyond what a player sees.

   One self-contained function, handed to the page as text.
   makeSliderThumbs(track, seed, opts) -> { frame(world, ctx) -> { steer, touch, go, hb }, P, log };
   touch: the thumb is on the slider (else the slider is let go, and
   springs back unless the known answer has taken the spring away).
   ctx: { state, prompt }. opts.scale multiplies reaction and hold times. */
export function makeSliderThumbs(track, seed, opts) {
  const o = opts || {};
  const T = {
    REACT: [0.18, 0.32], LEAD: [0.1, 0.3], LOOK_T: [0.55, 0.9], LOOK_MIN: 6,
    DEAD: [2, 5],               // degrees off before the thumb moves at all
    FULL_AT: [10, 22],          // degrees off at which the thumb goes to the end of the slider
    THUMB_HZ: [1.6, 2.6],       // the thumb's spring, cycles a second
    THUMB_DAMP: [0.35, 0.6],    // its damping (under 1 overshoots: 0.35 overshoots by about 30 per cent, 0.6 by about 10)
    LETGO: [0.03, 0.15],        // chance a second of letting go of the slider
    LETGO_T: [0.2, 0.7],        // s off it
    LAND: [0.1, 0.35],          // how far off its aim the thumb lands again, as a share of the slider's half
    CENTRE_LETGO: [0.3, 0.7],   // chance, once the car points right again with the thumb well out, that the thumb lets go to centre the knob (the spring does it) rather than sliding back
    CENTRE_FROM: 0.3,           // the thumb this far out counts as well out
    WALL_FREEZE: [0.25, 0.6],
    DRIFT_BEFORE: 0.15, DRIFT_AFTER: [0.4, 0.8], DRIFT_AT: [-15, 10], DRIFT_HOLD: [0.3, 1.6],
    SLIDE_PUSH: [0.45, 1.0],    // how far a stranger pushes the slider into a slide
    UNSURE: [0.15, 0.45],       // chance per corner of doing something unsure coming in fast
    UNSURE_FAST: 20,
    LIFT_SHARE: 0.7,            // of those, lifting GO (the rest press BRAKE / DRIFT alone)
    LIFT_HOLD: [0.3, 1.0],
    UNSURE_HOLD: [0.2, 0.8],
    READ: [0.5, 1.2],
    BRAKE_PROMPT: 0.75, PROMPT_BRAKE_HOLD: [0.4, 1.0],
  };
  let s = (seed >>> 0) || 1;
  const rnd = () => { s += 0x6D2B79F5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const U = r => r[0] + (r[1] - r[0]) * rnd();
  const k = o.scale || 1;
  const P = { react: U(T.REACT) * k, lead: U(T.LEAD), lookT: U(T.LOOK_T), dead: U(T.DEAD), full: U(T.FULL_AT), hz: U(T.THUMB_HZ) / k, damp: U(T.THUMB_DAMP), letgo: U(T.LETGO), land: U(T.LAND), centre: U(T.CENTRE_LETGO), wallFreeze: U(T.WALL_FREEZE), driftAfter: U(T.DRIFT_AFTER), unsure: U(T.UNSURE), read: U(T.READ) };
  const C = track.centre, n = C.length, closed = track.kind === 'circuit', L = track.length;
  const at = i => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  const corners = (track.corners || []).map(c => ({ from: c.from, to: c.to, dir: c.dir === 'left' ? -1 : 1 })).sort((a, b) => a.from - b.from);
  const DT = 1 / 60, lag = Math.max(1, Math.round(P.react / DT)), w = 2 * Math.PI * P.hz;
  const seen = new Float64Array(lag + 7);
  let head = 0, frames = 0;
  const out = { steer: 0, touch: false, go: 0, hb: 0 };
  const st = { x: 0, v: 0, on: true, offT: 0, freeze: 0, slide: null, unsure: null, lift: null, plans: new Map(), prompt: null, promptT: 0, promptSeen: {}, driftPrompted: false, goSeenT: -1, lastTouch: false, lapCount: 0, prevAlong: undefined };
  const log = { slides: 0, unsure: 0, lifts: 0, letgos: 0, promptSlides: 0, promptBrakes: 0, freezes: 0, ends: 0 };

  function cornerAhead(sAlong) {
    let best = null, ahead = Infinity;
    for (const c of corners) {
      if (sAlong >= c.from && sAlong <= c.to) return { c, ahead: 0 };
      const a = closed ? ((c.from - sAlong) % L + L) % L : c.from - sAlong;
      if (a >= 0 && a < ahead) { ahead = a; best = c; }
    }
    return { c: best, ahead };
  }
  function planFor(c, lap) {
    const key = c.from + ':' + lap;
    if (!st.plans.has(key)) st.plans.set(key, { slide: rnd() < (st.driftPrompted ? P.driftAfter : T.DRIFT_BEFORE), at: U(T.DRIFT_AT), hold: U(T.DRIFT_HOLD) * k, push: U(T.SLIDE_PUSH), unsure: rnd() < P.unsure, lift: rnd() < T.LIFT_SHARE, hold2: 0, done: false, unsureDone: false });
    return st.plans.get(key);
  }
  function error(world) {
    const car = world.car, look = Math.max(T.LOOK_MIN, car.speed * P.lookT);
    const t = C[at(world.centreIndex + Math.round(look / 2))];
    const fx = -Math.sin(car.yaw), fz = -Math.cos(car.yaw), lx = -Math.cos(car.yaw), lz = Math.sin(car.yaw);
    const dx = t.x - car.x, dz = t.z - car.z;
    return -Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz) * 180 / Math.PI;
  }
  /* the thumb toward where it wants to be: a spring, so it overshoots */
  function thumbTo(want) {
    const a = w * w * (want - st.x) - 2 * P.damp * w * st.v;
    st.v += a * DT; st.x += st.v * DT;
    if (st.x > 1) { st.x = 1; st.v = Math.min(0, st.v); } else if (st.x < -1) { st.x = -1; st.v = Math.max(0, st.v); }
  }
  function frame(world, ctx) {
    frames++;
    const car = world.car, driving = ctx.state === 'drive';
    out.hb = 0;
    if (ctx.prompt !== st.prompt) { st.prompt = ctx.prompt; st.promptT = 0; } else st.promptT += DT;
    /* GO, once its prompt has been read (it comes over the countdown); without a prompt, at the start */
    if (st.goSeenT < 0 && (ctx.prompt === 'go' ? st.promptT >= P.read : driving && !ctx.prompt && frames > 1)) st.goSeenT = 0;
    if (!driving) { out.go = st.goSeenT >= 0 ? 1 : 0; out.touch = false; out.steer = 0; st.x = 0; st.v = 0; return out; }
    if (st.prevAlong !== undefined && closed && st.prevAlong - world.along > L / 2) st.lapCount++;
    st.prevAlong = world.along;
    seen[head] = error(world);
    const back = j => seen[((head - j) % seen.length + seen.length) % seen.length];
    const e = frames > lag + 6 ? back(lag) + P.lead * (back(lag) - back(lag + 6)) * 10 : 0;
    head = (head + 1) % seen.length;
    if (world.touching && !st.lastTouch) { st.freeze = P.wallFreeze; log.freezes++; }
    st.lastTouch = !!world.touching;
    const { c, ahead } = cornerAhead(world.along);
    const plan = c ? planFor(c, st.lapCount) : null;
    if (ctx.prompt === 'drift') st.driftPrompted = true;
    if (ctx.prompt === 'drift' && st.promptT >= P.read && !st.promptSeen.drift && !st.slide) { st.promptSeen.drift = true; log.promptSlides++; st.slide = { dir: c ? c.dir : (e >= 0 ? 1 : -1), left: U(T.DRIFT_HOLD) * k, push: U(T.SLIDE_PUSH) }; }
    if (ctx.prompt === 'brake' && st.promptT >= P.read && !st.promptSeen.brake) { st.promptSeen.brake = true; if (rnd() < T.BRAKE_PROMPT) { st.unsure = { left: U(T.PROMPT_BRAKE_HOLD) }; log.promptBrakes++; } }
    if (plan && !st.slide && !st.unsure && !st.lift) {
      if (plan.slide && !plan.done && (ahead > 0 ? -ahead : world.along - c.from) >= plan.at) { plan.done = true; log.slides++; st.slide = { dir: c.dir, left: plan.hold, push: plan.push }; }
      else if (plan.unsure && !plan.unsureDone && ahead > 0 && ahead < 25 && car.speed > T.UNSURE_FAST) { plan.unsureDone = true; if (plan.lift) { log.lifts++; st.lift = { left: U(T.LIFT_HOLD) }; } else { log.unsure++; st.unsure = { left: U(T.UNSURE_HOLD) }; } }
    }
    /* off the slider now and then, and back on a little off */
    if (st.on && st.freeze <= 0 && !st.slide && rnd() < P.letgo * DT) { st.on = false; st.offT = U(T.LETGO_T); log.letgos++; }
    if (!st.on) { st.offT -= DT; if (st.offT <= 0) { st.on = true; st.landed = true; } }
    let want = Math.abs(e) > P.dead ? Math.max(-1, Math.min(1, e / P.full)) : 0;
    /* pointing right again with the thumb well out: now and then the thumb just lets go, for the spring to centre it */
    if (want === 0 && st.on && st.freeze <= 0 && !st.slide && !st.unsure && Math.abs(st.x) > T.CENTRE_FROM) { if (!st.centreAsked) { st.centreAsked = true; if (rnd() < P.centre) { st.on = false; st.offT = U(T.LETGO_T); log.centres = (log.centres || 0) + 1; } } }
    else if (want !== 0) st.centreAsked = false;
    if (st.slide) { want = st.slide.dir * st.slide.push; out.hb = 1; st.slide.left -= DT; if (st.slide.left <= 0) st.slide = null; }
    else if (st.unsure) { out.hb = 1; want = 0; st.unsure.left -= DT; if (st.unsure.left <= 0) st.unsure = null; }
    if (st.freeze > 0) { st.freeze -= DT; }
    else if (st.on) {
      if (st.landed) { st.landed = false; st.x = Math.max(-1, Math.min(1, want + (rnd() * 2 - 1) * P.land)); st.v = 0; }
      thumbTo(want);
    }
    else { st.x = 0; st.v = 0; }   // the thumb is off: the knob is where the slider puts it (the probe reads touch false)
    if (Math.abs(st.x) >= 0.999) log.ends++;
    out.go = st.goSeenT >= 0 ? 1 : 0;
    if (st.lift) { out.go = 0; st.lift.left -= DT; if (st.lift.left <= 0) st.lift = null; }
    out.touch = st.on;
    out.steer = Math.round(st.x * 1000) / 1000;
    return out;
  }
  return { frame, P, log, T };
}
