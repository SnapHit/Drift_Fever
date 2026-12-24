/* THE DIRECTOR (briefs/SPECTACLE.md 3): the camera's big moments, laid
   over the chase camera without touching it. The chase camera
   (camera/chase.js, TUNE.CAMERA, set by the author through play) runs
   every frame exactly as before; the director then moves the three.js
   camera on from where the chase camera put it, and only:

   - over the countdown, a sweep that starts in front of the car, low,
     and swings round beside it to end exactly on the chase camera
     well before GO (the countdown's length is unchanged, and nothing
     about the controls is);
   - when a big chain is banked, a kick: the view pulls back and widens
     for a moment, more for a bigger multiplier;
   - on a hard hit, a harder shake than the chase camera's own;
   - at the finish, the camera swings round to look at the car side on
     while the run plays out in slow motion, then holds there behind the
     results. Slow motion is only ever after the line: the score is
     settled when the car crosses it, and the physics steps it takes in
     slow motion are the same steps, only drawn over more frames.

   Drawn only: nothing here is read by the physics or the score. Every
   number of taste is in DIRECTOR. */
export const DIRECTOR = {
  /* the countdown's sweep, over u from 0 (the countdown starts) to 1 (GO) */
  SWEEP_END:      0.8,     // share of the countdown by which the camera is on the chase camera
  SWEEP_AHEAD:    6.0,     // m in front of the car the sweep starts, low, looking back at its face
  SWEEP_LOW:      1.2,     // m above the road there
  SWEEP_RISE:     1.5,     // m it rises as it swings round beside the car (kept under a start gantry's banner, 2.9 m up)
  SWEEP_SIDE:     4.2,     // m out to the side halfway round, staying over the road
  SWEEP_LOOK_UP:  1.6,     // m above the road the sweep looks, over the roof, so the car sits under the countdown's number and not behind it
  /* a battle's sweep (briefs/RIVALS.md 3): from in front of both cars, looking back at the pair, round the side away from the rival */
  BATTLE:         true,    // a battle has its own sweep (false: the solo sweep, which can start inside a rival right ahead)
  BATTLE_AHEAD:   9.0,     // m in front of the rival's car it starts
  BATTLE_LOW:     1.6,     // m above the road there
  BATTLE_SIDE:    5.5,     // m out on the side away from him, halfway round
  BATTLE_PAIR:    0.6,     // share of the way from the player to the rival the look starts at (the pair in frame), easing to the player
  /* a drift race starts level (briefs/DRIFT-RACE.md): the sweep ends on the chase camera pulled back and turned to the pair, so both cars are in view at GO, side by side; after GO it eases into the chase camera */
  RACE_PAIR_BACK: 3.5,     // m the end of the sweep sits back from the chase camera, along its view
  RACE_PAIR_LOOK: 0.5,     // share of the way from the player to the rival the camera and its look are moved across
  RACE_PAIR_OUT:  0.9,     // s after GO for the view to ease into the chase camera
  TALL_AHEAD:     1.3,     // on a screen held upright, which is narrow, the sweep starts this much further off, looking at the middle of the pair, or one of them is cut
  /* the kick when a chain is banked */
  KICK_FROM:      3,       // the multiplier a banked chain needs
  KICK_BACK:      [0.9, 2.2],   // m the view pulls back, at KICK_FROM and at x8
  KICK_FOV:       [4, 9],  // degrees wider
  KICK_TIME:      0.5,     // s for it to settle
  /* the shake on a hard hit, on top of the chase camera's */
  HIT_SHAKE:      0.22,    // m
  HIT_SHAKE_TIME: 0.4,     // s
  HIT_SHAKE_HZ:   17,
  /* the finish */
  SLOW:           0.28,    // the speed of time after the line
  SLOW_EASE:      0.18,    // s for time to slow
  SIDE_DIST:      6.8,     // m to the side of the car
  SIDE_AHEAD:     1.2,     // m ahead of it
  SIDE_HEIGHT:    1.5,     // m above the road
  SIDE_TIME:      0.75,    // s for the camera to swing round
  CROSS_TIME:     0.9,     // s for it to go round the end of the car to the other side, when the car slides up against the wall the camera would stand behind
  CROSS_MAX:      2,       // and how often it may
  SIDE_FOV:       48,      // degrees
  ROOM_TIME:      0.6,     // s for the view to slide until the car stands in the part of the screen the results leave clear
  ROOM_CAR:       [7, 2.6], // m, long and high, the box that part must hold: the car, its perspective and some air
};

const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;

export function createDirector(THREE) {
  const s = { kick: 0, kickK: 0, shake: 0, shakeT: 0, room: 0, finishT: -1, side: 1, crossT: 0, crosses: 0, end: 1, timeScale: 1, fx: 0, fz: 0, pair: 1 };
  const look = new THREE.Vector3(), dir = new THREE.Vector3(), from = new THREE.Vector3();
  const pv = { px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0 };
  /* the race's pair view: the chase camera moved back along its view and across towards the rival */
  function pairView(pose, chaseState, other) {
    const D = DIRECTOR, mx = (other.x - pose.x) * D.RACE_PAIR_LOOK, mz = (other.z - pose.z) * D.RACE_PAIR_LOOK;
    const bx = chaseState.px - chaseState.tx, by = chaseState.py - chaseState.ty, bz = chaseState.pz - chaseState.tz, bl = Math.hypot(bx, by, bz) || 1;
    pv.px = chaseState.px + bx / bl * D.RACE_PAIR_BACK + mx; pv.py = chaseState.py + by / bl * D.RACE_PAIR_BACK; pv.pz = chaseState.pz + bz / bl * D.RACE_PAIR_BACK + mz;
    pv.tx = chaseState.tx + mx; pv.ty = chaseState.ty; pv.tz = chaseState.tz + mz;
    return pv;
  }

  function reset() { s.kick = 0; s.shake = 0; s.finishT = -1; s.timeScale = 1; s.pair = 1; }
  /* a banked chain: the value and its multiplier */
  function bank(mult) { if (mult >= DIRECTOR.KICK_FROM) { s.kick = 1; s.kickK = Math.min(1, (mult - DIRECTOR.KICK_FROM) / Math.max(1, 8 - DIRECTOR.KICK_FROM)); } }
  function hardHit() { s.shake = 1; }
  /* the line is crossed: the slow motion and the swing begin; side is
     the car's left (1) or right (-1), whichever has more room */
  function finish(side) { if (s.finishT < 0) { s.finishT = 0; s.side = side || 1; s.crossT = 0; s.crosses = 0; } }
  /* THE VIEW FROM THE ROAD, NOT FROM BEHIND THE WALL (25 December 2026, from the independent test: a car that crosses fast slides on to the outside of the bend, and the picture over YOU WIN was a fence with the car behind it, three times in three). lat: the car's metres left of the road's centre; left, fwd: how far its left side and its nose point to the road's left, -1 to 1; half: the road's half width, where the wall is. Called every frame of the finish: when the side the camera is on is beyond the wall and the other is not, it goes round the end of the car that has more road beyond it */
  function clear(lat, left, fwd, half) {
    const D = DIRECTOR; if (s.finishT < 0 || s.crossT > 0 || s.crosses >= D.CROSS_MAX) return;
    const from = side => Math.abs(lat + side * left * D.SIDE_DIST + fwd * D.SIDE_AHEAD), here = from(s.side), there = from(-s.side);
    if (here <= half - 0.4 || there > here - 1.5) return;
    s.side = -s.side; s.crossT = D.CROSS_TIME; s.crosses++; s.end = Math.abs(lat + fwd * D.SIDE_DIST) <= Math.abs(lat - fwd * D.SIDE_DIST) ? 1 : -1;
  }

  /* After chase.update has written cam. mode: 'countdown' (u, 0 to 1),
     'drive', 'finish' (from the line to the results and behind them). */
  function apply(mode, pose, cam, dt, u, chaseState, battle) {
    const D = DIRECTOR;
    const y0 = pose.y || 0;
    if (mode === 'countdown' && battle && D.BATTLE) {
      const k = ease(Math.min(1, u / D.SWEEP_END));
      chaseState = pairView(pose, chaseState, battle);
      s.pair = 1;
      if (k >= 1) { cam.position.set(chaseState.px, chaseState.py, chaseState.pz); look.set(chaseState.tx, chaseState.ty, chaseState.tz); cam.lookAt(look); return; }
      const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw), lx = -Math.cos(pose.yaw), lz = Math.sin(pose.yaw);
      /* the rival ahead of the player, and the side away from him */
      const rx = battle.x - pose.x, rz = battle.z - pose.z, ahead = rx * fx + rz * fz, away = (rx * lx + rz * lz) > 0 ? -1 : 1;
      const phi = (1 - k) * Math.PI;
      const tall = cam.aspect < 1, front = ahead + D.BATTLE_AHEAD * (tall ? D.TALL_AHEAD : 1);
      const along = (Math.cos(phi) < 0 ? -Math.cos(phi) * front : -Math.cos(phi) * D.SWEEP_AHEAD), up = D.BATTLE_LOW + Math.sin(phi) * (D.SWEEP_RISE - (D.BATTLE_LOW - D.SWEEP_LOW)), side = Math.sin(phi) * D.BATTLE_SIDE * away;
      const px = pose.x + fx * along + lx * side, pz = pose.z + fz * along + lz * side, py = y0 + up;
      const w = ease(Math.max(0, (k - 0.55) / 0.45)), pair = (tall ? 0.5 : D.BATTLE_PAIR) * (1 - ease(k / 0.7));
      cam.position.set(lerp(px, chaseState.px, w), lerp(py, chaseState.py, w), lerp(pz, chaseState.pz, w));
      look.set(lerp(pose.x + rx * pair, chaseState.tx, w), lerp(y0 + D.SWEEP_LOOK_UP * 0.6, chaseState.ty, w), lerp(pose.z + rz * pair, chaseState.tz, w));
      cam.lookAt(look);
      return;
    }
    if (mode === 'countdown') {
      const k = ease(Math.min(1, u / D.SWEEP_END));
      if (k >= 1) return;
      /* round the car at the height of its roof, from in front of it (phi = pi) by its side to behind it (phi = 0), staying over the road */
      const phi = (1 - k) * Math.PI;
      const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw), lx = -Math.cos(pose.yaw), lz = Math.sin(pose.yaw);
      const along = -Math.cos(phi) * D.SWEEP_AHEAD, up = D.SWEEP_LOW + Math.sin(phi) * D.SWEEP_RISE, side = Math.sin(phi) * D.SWEEP_SIDE;
      const px = pose.x + fx * along + lx * side, pz = pose.z + fz * along + lz * side, py = y0 + up;
      /* blended into the chase camera's own position and look, so it lands on it exactly */
      const w = ease(Math.max(0, (k - 0.55) / 0.45));
      cam.position.set(lerp(px, chaseState.px, w), lerp(py, chaseState.py, w), lerp(pz, chaseState.pz, w));
      look.set(lerp(pose.x, chaseState.tx, w), lerp(y0 + D.SWEEP_LOOK_UP, chaseState.ty, w), lerp(pose.z, chaseState.tz, w));
      cam.lookAt(look);
      return;
    }
    if (mode === 'finish' && s.finishT >= 0) {
      s.finishT += dt;
      const k = ease(s.finishT / D.SIDE_TIME);
      /* round the car by the angle from straight ahead of it, its left positive */
      const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw), lx = -Math.cos(pose.yaw), lz = Math.sin(pose.yaw), off = Math.hypot(D.SIDE_DIST, D.SIDE_AHEAD);
      let a = Math.atan2(D.SIDE_DIST, D.SIDE_AHEAD) * s.side;
      if (s.crossT > 0) { s.crossT = Math.max(0, s.crossT - dt); a = lerp(s.end > 0 ? -a : s.side * Math.PI * 2 - a, a, ease(1 - s.crossT / D.CROSS_TIME)); }
      const px = pose.x + (fx * Math.cos(a) + lx * Math.sin(a)) * off, pz = pose.z + (fz * Math.cos(a) + lz * Math.sin(a)) * off, py = y0 + D.SIDE_HEIGHT;
      from.copy(cam.position);
      cam.position.set(lerp(from.x, px, k), lerp(from.y, py, k), lerp(from.z, pz, k));
      look.set(lerp(chaseState.tx, pose.x, k), lerp(chaseState.ty, y0 + 0.7, k), lerp(chaseState.tz, pose.z, k));
      cam.lookAt(look);
      const fov = lerp(cam.fov, D.SIDE_FOV, k);
      if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
      s.timeScale = lerp(1, D.SLOW, ease(s.finishT / D.SLOW_EASE));
      return;
    }
    s.timeScale = 1;
    /* a race, just after GO: from the pair view into the chase camera */
    if (mode === 'drive' && battle && D.BATTLE && s.pair > 0) {
      const w = ease(s.pair), q = pairView(pose, chaseState, battle);
      cam.position.set(lerp(chaseState.px, q.px, w), lerp(chaseState.py, q.py, w), lerp(chaseState.pz, q.pz, w));
      look.set(lerp(chaseState.tx, q.tx, w), lerp(chaseState.ty, q.ty, w), lerp(chaseState.tz, q.tz, w));
      cam.lookAt(look);
      s.pair = Math.max(0, s.pair - dt / D.RACE_PAIR_OUT);
    }
    /* the kick: back along the view and wider, easing out */
    if (s.kick > 0) {
      const e = s.kick * s.kick;
      cam.getWorldDirection(dir);
      cam.position.addScaledVector(dir, -lerp(D.KICK_BACK[0], D.KICK_BACK[1], s.kickK) * e);
      cam.fov += lerp(D.KICK_FOV[0], D.KICK_FOV[1], s.kickK) * e;
      cam.updateProjectionMatrix();
      s.kick = Math.max(0, s.kick - dt / D.KICK_TIME);
    }
    if (s.shake > 0) {
      s.shakeT += dt;
      const a = D.HIT_SHAKE * s.shake * s.shake, w = s.shakeT * D.HIT_SHAKE_HZ * Math.PI * 2;
      cam.position.x += Math.sin(w) * a; cam.position.y += Math.cos(w * 1.3) * a * 0.6; cam.position.z += Math.sin(w * 0.7 + 1) * a;
      s.shake = Math.max(0, s.shake - dt / D.HIT_SHAKE_TIME);
    }
  }
  /* THE FINISHED CAR IN THE CLEAR (23 December 2026): behind the results the
     view slides, and draws back where it must, until the whole car stands
     in the part of the screen they leave free (ui/screens.js clearRoom:
     [cx, cy, w, h] in px). Drawn only; null, any other state, gives the
     whole view back at once. */
  function room(cam, view, r, dt) {
    const D = DIRECTOR;
    if (!r || r[2] < 60 || r[3] < 60) { if (s.room) { s.room = 0; cam.clearViewOffset(); } return; }
    s.room = Math.min(1, s.room + dt / D.ROOM_TIME);
    const e = ease(s.room), px = view.h / 2 / (Math.tan(D.SIDE_FOV * Math.PI / 360) * D.SIDE_DIST);
    const out = 1 + (Math.max(1, D.ROOM_CAR[0] * px / r[2], D.ROOM_CAR[1] * px / r[3]) - 1) * e;
    const cx = view.w / 2 + (r[0] - view.w / 2) * e, cy = view.h / 2 + (r[1] - view.h / 2) * e;
    cam.setViewOffset(view.w, view.h, view.w / 2 - cx * out, view.h / 2 - cy * out, view.w * out, view.h * out);
  }

  return { state: s, reset, bank, hardHit, finish, clear, apply, room, get timeScale() { return s.timeScale; } };
}
