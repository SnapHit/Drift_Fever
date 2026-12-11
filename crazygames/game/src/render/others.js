/* THE OTHER CARS IN THE LIVE PARK (briefs/PARK-LIVE.md 2), drawn by the
   scene. Each in its own car model, paint, wheels and glow, placed where
   the live client says it is now (interpolated in the past), its wheels
   turning and steering, laying tyre marks while it slides. Smoke and
   tail-light trails come from a few effect kits (env/effects.js and
   env/show.js, the rival's own), lent each frame to the nearest cars
   that are sliding; a distant car draws with its marks alone, or bare.
   A horn throws a ring out across the ground from its car; two cars
   passing through each other leave a puff. Nothing here is read by the
   physics or the score.

   The scene hands in what it already has (kit): how it mounts and
   lights a car, lays marks, and makes the effects, so the others look
   exactly as the player's car and the rival do. Every number of taste
   is in OTHERS. */
import { lookOf, glowHex, smokeHex } from '../garage/cosmetics.js';
import { paintById, carById } from '../garage/roster.js';
import { FLAG } from '../live/protocol.js';

export const OTHERS = {
  KITS:        { low: 1, high: 2 },   // effect kits (smoke, trails, brake lights' glow), lent to the nearest sliding cars
  FX_NEAR:     70,       // m: a car further than this from the camera gets no kit
  FX_KEEP:     1.25,     // a kit stays on its car until it is this much further than FX_NEAR, so kits do not flit
  MARK_NEAR:   90,       // m: a car further than this lays no tyre marks
  FAR:         260,      // m: a car further than this is not drawn at all (the fog has it)
  LOD:         45,       // m: a car further than this is drawn plain: no wheels, no underglow, no shadow (each is draw calls, twice over for a shadow; a wheel there is a few pixels)
  WHEEL_R:     0.33,     // m, for turning the wheels from the speed
  SLIDE_PEAK:  12,       // degrees of slide that read as a full slide for the marks and the smoke
  RING:        { n: 6, from: 1.5, to: 16, time: 0.9, opacity: 0.85, colour: 0xffd34d, width: 0.09 },   // the horn's ring: m out, s, its colour
  PUFF:        { n: 4, from: 0.8, to: 3.2, time: 0.55, opacity: 0.75, colour: 0xffffff },          // the pass through puff
};

const TURN = Math.PI * 2;

/* kit: { THREE, scene, mount(root, id, paintHex, look) -> { model, bRear, half }, light(model), glowK(), poseWheels(model, c),
          skids(pose, c, rig, nameL, nameR), clearMarkNames(names), effects(smokeHex) -> { fx, show }, updateFx(k, dt, pose, world, rig, ctx),
          tier(), ground() } */
export function createOthers(kit) {
  const { THREE, scene } = kit;
  const slots = new Map();
  const kits = [];
  let stats = { drawn: 0, kitted: 0, marking: 0 };

  /* the horn's rings and the puffs: small pools of plain meshes, the form every phone draws */
  const ringGeo = new THREE.RingGeometry(1 - OTHERS.RING.width, 1, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const rings = [];
  for (let i = 0; i < OTHERS.RING.n; i++) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: OTHERS.RING.colour, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.renderOrder = 3; m.frustumCulled = false; m.userData.t = -1; scene.add(m); rings.push(m);
  }
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffs = [];
  for (let i = 0; i < OTHERS.PUFF.n; i++) {
    const m = new THREE.Mesh(puffGeo, new THREE.MeshBasicMaterial({ color: OTHERS.PUFF.colour, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 3; m.userData.t = -1; scene.add(m); puffs.push(m);
  }
  function ring(x, z) { const m = rings.find(r => r.userData.t < 0) || rings.reduce((a, b) => (a.userData.t > b.userData.t ? a : b)); m.userData.t = 0; m.position.set(x, 0.08, z); m.visible = true; }
  function puff(x, z) { const m = puffs.find(r => r.userData.t < 0) || puffs.reduce((a, b) => (a.userData.t > b.userData.t ? a : b)); m.userData.t = 0; m.position.set(x, 0.9, z); m.visible = true; }
  function tickPools(dt) {
    for (const m of rings) {
      if (m.userData.t < 0) continue;
      m.userData.t += dt; const k = m.userData.t / OTHERS.RING.time;
      if (k >= 1) { m.userData.t = -1; m.visible = false; continue; }
      const s = OTHERS.RING.from + (OTHERS.RING.to - OTHERS.RING.from) * (1 - (1 - k) * (1 - k));
      m.scale.set(s, 1, s); m.material.opacity = OTHERS.RING.opacity * (1 - k);
    }
    for (const m of puffs) {
      if (m.userData.t < 0) continue;
      m.userData.t += dt; const k = m.userData.t / OTHERS.PUFF.time;
      if (k >= 1) { m.userData.t = -1; m.visible = false; continue; }
      const s = OTHERS.PUFF.from + (OTHERS.PUFF.to - OTHERS.PUFF.from) * Math.sqrt(k);
      m.scale.set(s, s * 0.7, s); m.material.opacity = OTHERS.PUFF.opacity * (1 - k);
    }
  }

  function dress(slot, o) {
    if (slot.model) { slot.root.remove(slot.model.group); slot.model.dispose(); slot.model = null; }
    const look = lookOf(o.look);
    const r = kit.mount(slot.root, o.car, o.hex != null ? o.hex : paintById(o.paint || carById(o.car).paint).hex, look);   // o.hex: the player's colour in the room (live/ui.js liveColour)
    slot.model = r.model; slot.rig.bRear = r.bRear; slot.rig.half = r.half; slot.look = look; slot.lookKey = o.key; slot.plain = null;
    kit.light(r.model);
    if (r.model.setUnderglow) r.model.setUnderglow(glowHex(look.glow), kit.glowK());
  }
  /* near, the whole car; past OTHERS.LOD, its body alone, casting no shadow */
  function plain(slot, on) {
    if (slot.plain === on || !slot.model) return;
    slot.plain = on;
    const m = slot.model;
    for (const k of ['fl', 'fr', 'rl', 'rr']) if (m.wheels && m.wheels[k]) m.wheels[k].pivot.visible = !on;
    if (m.underglow) m.underglow.visible = !on && glowHex(slot.look.glow) != null;
    m.group.traverse(o => { if (o.isMesh && o !== m.underglow) o.castShadow = !on; });
  }
  function slotFor(o) {
    let s = slots.get(o.id);
    if (!s) {
      const root = new THREE.Group();
      scene.add(root);
      s = { id: o.id, root, model: null, look: null, lookKey: '', rig: { bRear: 1.4, half: 0.8 }, wheelF: 0, wheelR: 0, kit: null,
        car: { speed: 0, wvx: 0, wvz: 0, rearSlide: 0, hb: 0, spinning: 0, drifting: 0, boost: 0, brake: 0, steer: 0, wheelF: 0, wheelR: 0, pitch: 0, roll: 0, slip: 0, yaw: 0, x: 0, z: 0, y: 0 },
        world: { car: null, ground: null, hit: null, touching: false, wallNx: 0, wallNz: 0 }, pose: { x: 0, y: 0, z: 0, yaw: 0 },
        marks: ['ol' + o.id, 'or' + o.id], ringT: -1 };
      s.world.car = s.car;
      slots.set(o.id, s);
    }
    if (s.lookKey !== o.key) dress(s, o);
    return s;
  }
  function drop(s) {
    if (s.kit) { freeKit(s.kit); s.kit = null; }
    if (s.model) { s.root.remove(s.model.group); s.model.dispose(); }
    scene.remove(s.root);
    kit.clearMarkNames(s.marks);
    slots.delete(s.id);
  }
  function freeKit(k) { k.owner = null; k.fx.clear(); if (k.show) k.show.clear(); }
  function ensureKits() {
    const want = OTHERS.KITS[kit.tier()] || OTHERS.KITS.low;
    while (kits.length < want) kits.push(Object.assign({ owner: null, smoke: null }, kit.effects(null)));
    while (kits.length > want) { const k = kits.pop(); if (k.owner) k.owner.kit = null; kit.disposeEffects(k); }
  }

  /* list: the cars to draw now, each { id, car, paint, look, key (changes when the look does), x, z, yaw, speed, slip, steer, flags, vx, vz };
     cam: the camera's position { x, z } */
  function update(list, dt, cam) {
    const seen = new Set();
    let drawn = 0, marking = 0;
    const cands = [];
    for (const o of list) {
      seen.add(o.id);
      const s = slotFor(o);
      const d = Math.hypot(o.x - cam.x, o.z - cam.z);
      s.dist = d;
      if (d > OTHERS.FAR) { s.root.visible = false; continue; }
      s.root.visible = true; drawn++;
      plain(s, d > OTHERS.LOD);
      const c = s.car, p = s.pose;
      p.x = o.x; p.z = o.z; p.y = 0; p.yaw = o.yaw;
      c.x = o.x; c.z = o.z; c.yaw = o.yaw; c.speed = Math.abs(o.speed); c.wvx = o.vx || 0; c.wvz = o.vz || 0; c.slip = o.slip; c.steer = o.steer;
      const slideDeg = Math.abs(o.slip) * 360 / TURN, sliding = !!(o.flags & FLAG.SLIDING);
      c.rearSlide = sliding ? Math.max(0.9, Math.min(2, slideDeg / OTHERS.SLIDE_PEAK)) : Math.min(0.85, slideDeg / OTHERS.SLIDE_PEAK);
      c.hb = o.flags & FLAG.HANDBRAKE ? 1 : 0; c.spinning = o.flags & FLAG.SPINNING ? 1 : 0; c.drifting = o.flags & FLAG.DRIFTING ? 1 : 0;
      c.boost = o.flags & FLAG.BOOST ? 1 : 0; c.brake = o.flags & FLAG.BRAKING ? 1 : 0;
      s.wheelF += o.speed / OTHERS.WHEEL_R * dt; s.wheelR += (c.hb ? o.speed * 0.3 : o.speed) / OTHERS.WHEEL_R * dt; c.wheelF = s.wheelF; c.wheelR = s.wheelR;
      s.root.position.set(o.x, 0, o.z);
      s.root.rotation.set(0, o.yaw, 0, 'YXZ');
      kit.poseWheels(s.model, c);
      if (d <= OTHERS.MARK_NEAR) { kit.skids(p, c, s.rig, s.marks[0], s.marks[1]); marking++; } else kit.clearMarkNames(s.marks);
      if (d <= OTHERS.FX_NEAR * OTHERS.FX_KEEP && (sliding || c.brake || c.boost || s.kit)) cands.push(s);
    }
    for (const s of [...slots.values()]) if (!seen.has(s.id)) drop(s);
    /* the kits to the nearest candidates; a kit keeps its car while it is still one */
    if (cands.length || kits.length) ensureKits();   // made the first time a car needs one, not for a player alone
    cands.sort((a, b) => a.dist - b.dist);
    const keep = new Set(cands.filter(s => s.kit && s.dist <= OTHERS.FX_NEAR * OTHERS.FX_KEEP).slice(0, kits.length));
    for (const k of kits) if (k.owner && !keep.has(k.owner)) { k.owner.kit = null; freeKit(k); }
    for (const s of cands) {
      if (s.kit || s.dist > OTHERS.FX_NEAR) continue;
      const k = kits.find(q => !q.owner);
      if (!k) break;
      k.owner = s; s.kit = k;
    }
    let kitted = 0;
    for (const k of kits) {
      if (!k.owner) continue;
      const s = k.owner; kitted++;
      const want = smokeHex(s.look.smoke);
      if (k.smoke !== want) { k.smoke = want; if (k.fx.setSmoke) k.fx.setSmoke(want); }
      s.world.ground = kit.ground();
      kit.updateFx(k, dt, s.pose, s.world, s.rig, s);
    }
    tickPools(dt);
    stats = { drawn, kitted, marking, plain: [...slots.values()].filter(q => q.plain && q.root.visible).length, slots: slots.size, kits: kits.length };
    return stats;
  }
  function clear() { for (const s of [...slots.values()]) drop(s); for (const m of rings.concat(puffs)) { m.userData.t = -1; m.visible = false; } }
  function restyle() { for (const s of slots.values()) { kit.light(s.model); if (s.model && s.model.setUnderglow) s.model.setUnderglow(glowHex(s.look.glow), kit.glowK()); s.plain = null; } for (const k of kits.splice(0)) { if (k.owner) k.owner.kit = null; kit.disposeEffects(k); } }
  return { update, clear, ring, puff, restyle, slots, get stats() { return stats; }, root: id => { const s = slots.get(id); return s ? s.root : null; } };
}
