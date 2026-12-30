/* THE CHASE CAMERA. Sits behind and above the car on a heading that
   follows the car's with a lag, swings part way towards the direction of
   travel so a drift shows its angle, pulls back and widens with speed,
   and shakes on a hit. Pure arithmetic on the interpolated pose; the
   three.js camera is written at the end of update. Every constant is in
   TUNE.CAMERA.

   The angle the camera follows is the car's yaw plus SWING times the
   body slip (clamped), smoothed on the circle with time constant LAG.
   The shake is a decaying sine on a fixed frequency, so it is
   deterministic and bounded by SHAKE_MAX, which the on screen check in
   the probes relies on. */
import { TUNE } from '../tune.js';

const DEG = Math.PI / 180;
const ORBIT_SWING = 95 * DEG;   // how far the menu camera swings round from straight behind the car, either way: level with it and no further
const ORBIT_IN = 0.5;           // m it keeps inside the road's edge as it does

export function createChaseCamera() {
  const state = { yaw: 0, shake: 0, shakeT: 0, fov: TUNE.CAMERA.FOV, portrait: false, initialised: false, boostK: 0, leadIn: 0, lead: 0,
    px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0 };

  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  function reset(pose) { state.yaw = pose.yaw; state.shake = 0; state.leadIn = 0; state.lead = 0; state.initialised = true; }

  function hit(speed) {
    const C = TUNE.CAMERA;
    state.shake = Math.min(C.SHAKE_MAX, state.shake + speed * C.SHAKE);
  }

  /* pose: { x, z, yaw, slip, speed }; dt in seconds; writes cam (a
     three.js PerspectiveCamera, or anything with position, lookAt, fov,
     updateProjectionMatrix). */
  function update(pose, dt, cam, aspect) {
    const C = TUNE.CAMERA;
    if (!state.initialised) reset(pose);
    state.portrait = aspect < 1;
    // slip > 0 means the car travels to the left of its nose, so the direction of travel is yaw + slip
    const swing = Math.max(-C.SWING_MAX * DEG, Math.min(C.SWING_MAX * DEG, pose.slip * C.SWING));
    const target = pose.yaw + (pose.speed > 2 ? swing : 0);
    const k = 1 - Math.exp(-dt / Math.max(0.001, C.LAG));
    state.yaw = wrap(state.yaw + wrap(target - state.yaw) * k);
    const dist = (C.DISTANCE + C.DISTANCE_SPEED * pose.speed) * (state.portrait ? C.PORTRAIT_DISTANCE : 1);
    const height = C.HEIGHT * (state.portrait ? C.PORTRAIT_HEIGHT : 1);
    /* INTO THE CORNER, upright only: a narrow screen cannot hold a corner
       the car is about to turn into, so the camera goes a little way round
       the car towards the road LEAD_T seconds ahead: by LEAD_TURN of the
       angle to it, easing up to LEAD_MAX and never past it, and in and out
       through two stages of LEAD_LAG, so that it neither starts nor stops
       with a jolt; not at all when the road ahead is behind (a spin, the
       wrong way). The car keeps its place on the screen. On its side, and
       in the park, where there is no road, nothing leans.
       GENTLE since 31 December 2026, by the author's word after he played
       it ("really off-putting ... very jerky and unnatural. I think we can
       keep the corner camera movement but need to greatly lessen it").
       From 23 December it went up to 14 degrees round the car and looked up
       to 8 more past it, with a hard stop at both. Most corners asked for
       more, so it was thrown from one stop to the other, 20 degrees of
       picture, with the car pushed 14% of the screen's width to one side in
       more than half of all frames (test/upright/lean.js holds it now). */
    let want = 0;
    if (state.portrait && road && C.LEAD_T && pose.speed > 3) {
      const p = road(pose, Math.max(C.LEAD_MIN, pose.speed * C.LEAD_T));
      if (p) { const a = wrap(Math.atan2(-(p.x - pose.x), -(p.z - pose.z)) - state.yaw), m = Math.abs(a) / DEG; want = a * Math.max(0, Math.min(1, (C.LEAD_LOST - m) / 30)); }
    }
    const ek = 1 - Math.exp(-dt / Math.max(0.001, C.LEAD_LAG || 0.2));
    state.leadIn += (want - state.leadIn) * ek; state.lead += (state.leadIn - state.lead) * ek;
    const swung = state.lead ? C.LEAD_MAX * DEG * Math.tanh(state.lead * C.LEAD_TURN / (C.LEAD_MAX * DEG)) : 0;
    const cy = state.yaw + swung, fx = -Math.sin(cy), fz = -Math.cos(cy);
    state.px = pose.x - fx * dist; state.py = (pose.y || 0) + height; state.pz = pose.z - fz * dist;
    // the shake: a decaying sine on the look target, sideways and up
    state.shakeT += dt;
    state.shake *= Math.exp(-dt * C.SHAKE_DECAY);
    /* a fine rumble at speed, and more while boosting: drawn only, the
       physics never sees it */
    const rumble = Math.max(0, pose.speed - C.RUMBLE_FROM) * C.SPEED_RUMBLE * (1 + state.boostK);
    const sh = Math.min(C.SHAKE_MAX, state.shake + rumble);
    const sx = Math.sin(state.shakeT * C.SHAKE_HZ * Math.PI * 2) * sh;
    const sy = Math.cos(state.shakeT * C.SHAKE_HZ * Math.PI * 2 * 0.77) * sh * 0.6;
    const lx = -Math.cos(cy), lz = Math.sin(cy);
    const look = C.LOOK_AHEAD * (state.portrait ? C.PORTRAIT_LOOK : 1);
    state.tx = pose.x + fx * look + lx * sx; state.ty = (pose.y || 0) + C.LOOK_UP + sy; state.tz = pose.z + fz * look + lz * sx;
    state.boostK += ((pose.boost > 0 ? 1 : 0) - state.boostK) * (1 - Math.exp(-dt / Math.max(0.01, C.BOOST_FOV_TIME)));
    state.fov = (state.portrait ? C.FOV_PORTRAIT : C.FOV) + C.FOV_SPEED * pose.speed + C.BOOST_FOV * state.boostK;
    /* the cover look (TUNE.CAMERA.LOOK, only there): a screen wider than ASPECT_MAX sees no more across than ASPECT_MAX would */
    if (C.ASPECT_MAX && aspect > C.ASPECT_MAX) state.fov = 2 * Math.atan(Math.tan(state.fov * DEG / 2) * C.ASPECT_MAX / aspect) / DEG;
    if (ceiling) state.py = Math.min(state.py, ceiling(state.px, state.pz, pose));
    if (cam) {
      cam.position.set(state.px, state.py, state.pz);
      cam.lookAt(state.tx, state.ty, state.tz);
      if (cam.fov !== state.fov) { cam.fov = state.fov; cam.updateProjectionMatrix(); }
    }
  }

  /* The menu camera: a slow orbit around a point on the start line, for
     the menus, written straight to the three.js camera. grid: { yaw, the
     way the car on the grid points, half, half the road's width there },
     or null for all the way round. With it the camera swings behind the
     car from one side to the other at the same pace and stays inside the
     road (25 December 2026: the start's gantry stands 6 m ahead of the car
     at the camera's own height, and for three eighths of every round the
     picture was a post, the banner's edge, or its name back to front; and
     on most circuits a catch fence stands beside the grid). */
  function orbit(centre, t, cam, aspect, grid) {
    const C = TUNE.CAMERA;
    const portrait = aspect < 1;
    const ang = grid ? ORBIT_SWING * Math.sin(t * 0.25 / ORBIT_SWING) : t * 0.25, dist = portrait ? 11 : 9, height = portrait ? 4.2 : 3.2;
    const h = grid ? grid.yaw : 0, back = Math.cos(ang) * dist, side = Math.sin(ang) * (grid ? Math.min(dist, grid.half - ORBIT_IN) : dist);
    const y = centre.y || 0;   // the road's height at the start line
    /* behind a car is +sin, +cos of its yaw, and to its right +cos, -sin */
    cam.position.set(centre.x + Math.cos(h) * side + Math.sin(h) * back, y + height, centre.z - Math.sin(h) * side + Math.cos(h) * back);
    cam.lookAt(centre.x, y + 0.9, centre.z);
    const fov = portrait ? C.FOV_PORTRAIT : C.FOV;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }

  /* A ceiling over the camera, (x, z, pose) => the highest it may be, or
     null: the game sets one on a track with a bridge so the camera does
     not pass through the deck when the car drives under it. */
  let ceiling = null;
  function setCeiling(fn) { ceiling = fn || null; }
  /* the road, (pose, metres) => the centre line that far ahead of the car, or null: the game sets it on a track */
  let road = null;
  function setRoad(fn) { road = fn || null; }
  return { state, update, reset, hit, orbit, setCeiling, setRoad };
}

/* Is the car's whole box on screen? Projects the eight corners of the
   body's bounding box through the camera and returns the worst normalised
   device coordinate excess (0 or less means fully on screen), with the
   corner that was worst. The probes call this every frame. */
export function carOnScreen(THREE, cam, pose, dims, margin) {
  const hl = dims.halfLength, hw = dims.halfWidth, h = dims.height;
  const fx = -Math.sin(pose.yaw), fz = -Math.cos(pose.yaw), lx = -Math.cos(pose.yaw), lz = Math.sin(pose.yaw);
  let worst = -Infinity, worstCorner = null;
  const v = new THREE.Vector3();
  for (const f of [-hl, hl]) for (const l of [-hw, hw]) for (const y of [0, h]) {
    v.set(pose.x + fx * f + lx * l, (pose.y || 0) + y, pose.z + fz * f + lz * l);
    v.project(cam);
    const ex = Math.max(Math.abs(v.x) - (1 - (margin || 0)), Math.abs(v.y) - (1 - (margin || 0)), v.z > 1 ? 1 : -1);
    if (ex > worst) { worst = ex; worstCorner = { f, l, y, ndcX: v.x, ndcY: v.y }; }
  }
  return { excess: worst, corner: worstCorner, onScreen: worst <= 0 };
}
