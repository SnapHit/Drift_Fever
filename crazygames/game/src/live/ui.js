/* THE STUNT PARK, LIVE, AS A PLAYER MEETS IT (briefs/PARK-LIVE.md "What a
   player gets"). The connection is live/client.js; the other cars are
   drawn by render/others.js; this is everything between: whether live
   is on at all, the name kept on the device, the count by the park's
   list button, "Kira joined" and "Kira left" through the HUD's one place
   for what comes and goes, the name tags and reaction bubbles over the
   cars, the horn (a button on touch, H on a keyboard) and the six quick
   reactions (keys 1 to 6), mute, the invite link, the pass through puff
   and whoosh, and the car the tandem reads.

   LIVE IS ON only on the web build (never in CrazyGames' package), at
   driftfever.com, or anywhere a ?live= address asks for it (?live=on,
   or ?live=CODE, a friend's room); ?live=off turns it off. Everywhere
   else, the probes' own server included, nothing here runs and the park
   is the game as it was. On, it is still solo until the room says hello:
   rooms shut, full, unreachable or the device offline, and the park says
   nothing about it. */
import { createLive, poseFlags } from './client.js';
import { REACTIONS, LIVE, roomIndex } from './protocol.js';
import { cleanName, isBlocked, generatedName, nameFor } from './names.js';
import { ROSTER, PAINTS, carById, paintById } from '../garage/roster.js';
import { ITEMS, lookOf } from '../garage/cosmetics.js';
import { HOST } from '../sdk/host.js';
import { t, t as tr, onLang } from '../i18n/index.js';

/* a reaction as this phone shows it: they travel as numbers (live/protocol.js REACTIONS), so each phone says them in its own language (src/i18n/en.js 'react.<n>') */
export const reactionWord = n => t('react.' + n);

export const LIVE_UI = {
  NAME_KEY:   'driftfever.cg.live.name',   // the player's name on this device (wiped with every reset, src/reset.js, like the rest)
  TAG_UP:     2.25,     // m over a car its name tag sits
  TAG_NEAR:   35,       // m: a tag is full strength this near the camera
  TAG_FAR:    110,      // m: and gone by this far
  BUBBLE_MS:  2000,     // a reaction's bubble over a car
  HORN_HEAR:  140,      // m: a horn further than this is not heard; louder the closer
  PASS_IN:    2.4,      // m between two cars' centres that is a pass through
  PASS_OUT:   4.5,      // and clear again, before the next can be
  TANDEM_SAY: 0.35,     // s of the tandem's bonus before TANDEM! is said
  TANDEM_GAP: 1.5,      // s without it before it can be said again
  HIDDEN_MS:  30000,    // a page hidden this long leaves the room (a phone put away); back in view, it joins again
};

/* EACH PLAYER'S OWN COLOUR (11 December 2026, by the author's word): in
   the park everyone drives the same loaned car, so each car is painted by
   its seat in the room. The room gives every player the lowest number not
   in use (1 to 11), so no two cars in a room share a colour at any moment,
   and every phone paints the same player the same colour, the player's own
   car included. Seat 1 is the loan's amber, so a player alone looks as he
   always did. A reconnect may move a player to another seat, and colour. */
export const LIVE_COLOURS = [
  0xffb81c,   // 1 amber, the loan's own
  0x19d8ff,   // 2 cyan
  0xff2d8a,   // 3 magenta
  0x9be31c,   // 4 lime
  0xe8452c,   // 5 flame
  0xeef1f7,   // 6 white
  0x8f5bff,   // 7 violet
  0x2b5cff,   // 8 blue
  0x3df2b0,   // 9 mint
  0xff9ad5,   // 10 pink
  0xff7a1a,   // 11 tangerine
];
export function liveColour(id) { const n = LIVE_COLOURS.length; return LIVE_COLOURS[(((Math.round(id) || 1) - 1) % n + n) % n]; }
export const cssColour = hex => '#' + hex.toString(16).padStart(6, '0');

/* where live may run: { on, code, origin } */
export function liveConfig(query, loc) {
  const q = query ? query.get('live') : null;
  if (HOST !== 'web' || !loc || q === 'off' || q === '0') return { on: false, code: null, origin: null };
  const ours = /(^|\.)driftfever\.com$/i.test(loc.hostname || '');
  if (!ours && q === null) return { on: false, code: null, origin: null };
  return { on: true, code: q && roomIndex(q) >= 0 ? q.toUpperCase() : null, origin: loc.origin };
}

/* the car as it travels: five small numbers, and back */
export function lookIndexes(carId, paintId, look) {
  const L = lookOf(look), at = (list, id) => Math.max(0, list.findIndex(x => x.id === id));
  return [at(ROSTER, carId), at(PAINTS, paintId), at(ITEMS.wheels, L.wheels), at(ITEMS.glow, L.glow), at(ITEMS.smoke, L.smoke)];
}
export function lookFromIndexes(a) {
  const pick = (list, i) => (list[i] || list[0]).id;
  const car = pick(ROSTER, a[0]);
  return { car, paint: a[1] < PAINTS.length ? PAINTS[a[1]].id : carById(car).paint, look: { wheels: pick(ITEMS.wheels, a[2]), glow: pick(ITEMS.glow, a[3]), smoke: pick(ITEMS.smoke, a[4]) } };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* the game plays on with no memory */ } },
};

/* o: { hud, sound, cfg (liveConfig), others: () => render/others.js or null, onRoster: () => {} (the list, if open, is drawn again) } */
export function createLiveUi(o) {
  const cfg = o.cfg || { on: false };
  const hud = o.hud, sound = o.sound;
  let name = cleanName(store.get(LIVE_UI.NAME_KEY));
  if (!name || isBlocked(name)) { name = generatedName(); store.set(LIVE_UI.NAME_KEY, name); }
  const U = { hornsOf: new Map(), active: false, count: 0, list: [], tags: new Map(), pass: new Map(), tandemT: 0, tandemOff: 9, said: 0, hiddenTimer: null, lastLook: null, events: [], pickOpen: false };
  if (!cfg.on) return { enabled: false, get name() { return name; }, setName: n => setNameOnly(n), start() {}, stop() {}, frame: () => null, tandem: () => null, roster: () => [], invite: () => null, count: 0, state: 'off', ownHex: null, mute() {}, U };

  /* ---- the HUD's pieces ---- */
  const tagsEl = document.createElement('div'); tagsEl.id = 'livetags';
  hud.el.insertBefore(tagsEl, hud.el.firstChild);
  const own = document.createElement('div'); own.className = 'lbubble own'; own.hidden = true; tagsEl.appendChild(own);
  const bar = document.createElement('div'); bar.id = 'livebar'; bar.hidden = true;
  bar.innerHTML = '<div id="lpick" hidden>' + REACTIONS.map((r, i) => `<button type="button" data-r="${i}"><kbd>${(i + 1) % 10}</kbd><span></span></button>`).join('') + '</div>'
    + '<button type="button" id="lreact"><span>&#9786;</span></button>'
    + '<button type="button" id="lhorn"><span></span><kbd>H</kbd></button>';
  /* the bar's words in the chosen language, and again when it changes */
  const label = () => {
    for (const b of bar.querySelectorAll('#lpick [data-r]')) { const w = reactionWord(+b.dataset.r); b.setAttribute('aria-label', w); b.querySelector('span').textContent = w; }
    const rb = bar.querySelector('#lreact'), hb = bar.querySelector('#lhorn');
    rb.setAttribute('aria-label', t('live.reactAria')); rb.title = t('live.reactTitle'); hb.setAttribute('aria-label', t('live.hornAria')); hb.title = t('live.hornTitle'); hb.querySelector('span').textContent = t('live.HORN');
    showCount();
  };
  hud.el.appendChild(bar);
  const pick = bar.querySelector('#lpick'), hornBtn = bar.querySelector('#lhorn'), reactBtn = bar.querySelector('#lreact');
  const countEl = document.createElement('em'); countEl.id = 'plistL'; countEl.hidden = true;
  hud.plist.appendChild(countEl);
  const stop = e => { e.stopPropagation(); e.preventDefault(); };
  hornBtn.addEventListener('pointerdown', e => { stop(e); horn(); });
  reactBtn.addEventListener('pointerdown', e => { stop(e); setPick(!U.pickOpen); });
  pick.addEventListener('pointerdown', e => { const b = e.target.closest('[data-r]'); if (!b) return; stop(e); react(+b.dataset.r); setPick(false); });
  for (const el of [hornBtn, reactBtn, pick]) el.addEventListener('click', stop);
  function setPick(on) { U.pickOpen = !!on; pick.hidden = !on; reactBtn.classList.toggle('on', !!on); }
  window.addEventListener('keydown', e => {
    if ((!U.active || !U.inPark) && !U.lent || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (e.code === 'KeyH' && !U.lent) { e.preventDefault(); horn(); return; }
    const m = /^(Digit|Numpad)([0-9])$/.exec(e.code);   // 1 to 9, then 0 for the tenth
    if (m) { const n = (+m[2] + 9) % 10; if (n < REACTIONS.length) { e.preventDefault(); react(n); } }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (U.active && !U.hiddenTimer) U.hiddenTimer = setTimeout(() => { U.hiddenTimer = null; if (document.hidden && U.active) { client.stop(); U.awayStopped = true; } }, LIVE_UI.HIDDEN_MS); }
    else { if (U.hiddenTimer) { clearTimeout(U.hiddenTimer); U.hiddenTimer = null; } if (U.awayStopped && U.active) { U.awayStopped = false; client.start(); } }
  });

  /* ---- the connection ---- */
  const client = createLive({
    origin: cfg.origin, name, code: cfg.code, look: [0, 0, 0, 0, 0],
    online: () => { try { return navigator.onLine !== false; } catch (e) { return true; } },
    onEvent: ev => onEvent(ev),
  });
  label(); onLang(label);
  function onEvent(ev) {
      U.events.push(Object.assign({ at: performance.now() }, ev)); if (U.events.length > 200) U.events.shift();   // for the probes
      if (ev.type === 'join') say(t('live.joined', { name: ev.name }));
      else if (ev.type === 'left') { U.hornsOf.delete(ev.id); say(t('live.left', { name: ev.name })); }   // a seat let go: the next to take it starts its horns afresh
      else if (ev.type === 'count') { U.count = ev.count; showCount(); if (o.onRoster) o.onRoster(); }
      else if (ev.type === 'look') { if (o.onRoster) o.onRoster(); }
      else if (ev.type === 'name') { name = ev.name; store.set(LIVE_UI.NAME_KEY, name); if (o.onRoster) o.onRoster(); }
      else if (ev.type === 'state') { if (ev.state !== 'live') { U.count = 0; } showCount(); if (o.onRoster) o.onRoster(); }
      else if (ev.type === 'horn') heard(ev.id);
      else if (ev.type === 'react') { /* drawn from the other's own state in frame(): its bubble */ }
  }
  function say(text) { if (U.inPark) hud.notice(text, 'live'); }
  function showCount(force) {
    const n = force !== undefined ? force : client.state === 'live' ? client.count : 0;
    countEl.hidden = !n; countEl.textContent = n ? t('live.here', { n }) : '';   // short: it is a second line inside the list button, whose width the top row cannot spare (iphone/fit.js); the button says it in full
    hud.plist.setAttribute('aria-label', n ? t('hud.plistAria') + t('live.inParkAria', { n }) : t('hud.plistAria')); hud.plist.title = n ? t('hud.plistTitle') + ' \u00b7 ' + t('live.inParkTitle', { n }) : t('hud.plistTitle');
    hud.plist.classList.toggle('live', !!n);
  }
  function horn() {
    if (!client.horn()) return false;
    /* the horns in turn, from his seat's (12 December 2026, by the author's word: more fun than one each); no ring round the car (his word the same day) */
    U.hornN = (U.hornN || 0) + 1;
    if (sound.horn) sound.horn(client.id + U.hornN - 1, 0.8); else sound.ui('horn', 0.8);
    hornBtn.classList.remove('pulse'); void hornBtn.offsetWidth; hornBtn.classList.add('pulse');
    return true;
  }
  function react(n) {
    if (U.lent) return U.lent(n);
    if (!client.react(n)) return false;
    own.textContent = reactionWord(n); own.hidden = false; U.ownReactAt = performance.now();
    return true;
  }
  function heard(id) {
    const x = U.list.find(q => q.id === id), sc = o.others && o.others();
    if (!x || !U.pose) return;
    const d = Math.hypot(x.x - U.pose.x, x.z - U.pose.z);
    /* that player's horns in turn, from his seat's, counted as they reach this phone: the order he hears them in himself, unless one joined after his first */
    const k = U.hornsOf.get(id) || 0; U.hornsOf.set(id, k + 1);
    if (d < LIVE_UI.HORN_HEAR) { const lv = Math.pow(1 - d / LIVE_UI.HORN_HEAR, 1.5); if (sound.horn) sound.horn(id + k, lv); else sound.ui('horn', lv); }
  }
  function setNameOnly(raw) {
    const c = cleanName(raw);
    if (!c) return { ok: false, name, error: t('live.nameRule') };
    const blocked = isBlocked(c);
    name = blocked ? generatedName() : c;
    store.set(LIVE_UI.NAME_KEY, name);
    return { ok: true, name, blocked };
  }

  /* ---- the tags and bubbles over the cars ---- */
  function tagFor(x) {
    let t = U.tags.get(x.id);
    if (!t) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'ltag';
      el.innerHTML = '<b></b><span class="lbubble" hidden></span>';
      el.addEventListener('pointerdown', e => { stop(e); const nm = t.name; client.mute(nm, !client.muted(nm)); if (o.onRoster) o.onRoster(); });
      el.addEventListener('click', stop);
      tagsEl.appendChild(el);
      t = { el, nameEl: el.querySelector('b'), bubble: el.querySelector('.lbubble'), name: '', muted: null, shown: null, react: -1 };
      U.tags.set(x.id, t);
    }
    return t;
  }
  const V = { v: null };
  function place(el, x, y, z, camera, THREE, view) {
    if (!V.v) V.v = new THREE.Vector3();
    const p = V.v.set(x, y, z).project(camera);
    if (p.z > 1 || p.z < -1 || p.x < -1.2 || p.x > 1.2 || p.y < -1.2 || p.y > 1.2) return false;
    el.style.transform = 'translate(' + ((p.x * 0.5 + 0.5) * view.w).toFixed(1) + 'px,' + ((-p.y * 0.5 + 0.5) * view.h).toFixed(1) + 'px) translate(-50%,-100%)';
    return true;
  }

  return {
    enabled: true, U, client,
    get name() { return name; }, get state() { return client.state; }, get count() { return client.state === 'live' ? client.count : 0; }, get code() { return client.code; },
    /* entering the park (any way in) and leaving it */
    start(lookIdx) { U.active = true; U.lastLook = lookIdx || [0, 0, 0, 0, 0]; client.setIdentity(name, U.lastLook, true); client.start(cfg.code); showCount(); },
    stop() { U.active = false; U.inPark = false; client.stop(); clearAll(); showCount(); },
    setName(raw) { const r = setNameOnly(raw); if (r.ok) client.setIdentity(name, U.lastLook); return r; },
    setLook(lookIdx) { U.lastLook = lookIdx; client.setIdentity(name, lookIdx); },
    mute(nm, on) { client.mute(nm, on === undefined ? !client.muted(nm) : on); },
    roster() { return client.roster().map(p => Object.assign(p, { colour: cssColour(liveColour(p.id)) })); },
    /* the player's own colour while in a room (his seat's), else null: the car keeps the colour it has */
    get ownHex() { return U.active && client.state === 'live' && client.id ? liveColour(client.id) : null; },
    invite() { return client.state === 'live' && client.code ? cfg.origin + '/?live=' + client.code : null; },
    /* every frame while live is active. f: { dt, pose, car (world.car), camera, THREE, view, inPark (driving the park, not its list) };
       returns the cars for the scene and the map, or null when there is nothing to draw */
    frame(f) {
      U.inPark = !!f.inPark;
      U.pose = f.pose;
      const c = f.car;
      client.tick({ x: f.pose.x, z: f.pose.z, yaw: f.pose.yaw, speed: c.speed, slip: c.slip, steer: c.steer, flags: poseFlags(c) });
      const others = client.state === 'off' ? [] : client.others();
      const now = performance.now();
      U.list = others.map(x => { const L = lookFromIndexes(x.look), hex = liveColour(x.id); return Object.assign(x, { car: L.car, paint: L.paint, hex, look: L.look, key: x.look.join('.') + '|' + x.lookN + '|' + hex, colour: cssColour(hex), lookIdx: x.look }); });
      /* pass through: a puff and a whoosh as two cars' middles meet */
      const sc = o.others && o.others();
      for (const x of U.list) {
        const d = Math.hypot(x.x - f.pose.x, x.z - f.pose.z), was = U.pass.get(x.id) || false;
        if (!was && d < LIVE_UI.PASS_IN) { U.pass.set(x.id, true); if (sc) sc.puff((x.x + f.pose.x) / 2, (x.z + f.pose.z) / 2); sound.ui('whoosh', 1); U.passes = (U.passes || 0) + 1; }
        else if (was && d > LIVE_UI.PASS_OUT) U.pass.set(x.id, false);
      }
      /* tags and bubbles */
      const seen = new Set();
      for (const x of U.list) {
        seen.add(x.id);
        const t = tagFor(x), d = Math.hypot(x.x - f.camera.position.x, x.z - f.camera.position.z);
        if (t.name !== x.name) { t.name = x.name; t.nameEl.textContent = x.name; }
        if (t.colour !== x.colour) { t.colour = x.colour; t.el.style.setProperty('--lc', x.colour); }
        if (t.muted !== x.muted) { t.muted = x.muted; t.el.classList.toggle('muted', x.muted); t.el.setAttribute('aria-label', x.name + (x.muted ? tr('live.tagMuted') : tr('live.tagMute'))); }
        const k = d <= LIVE_UI.TAG_NEAR ? 1 : Math.max(0, 1 - (d - LIVE_UI.TAG_NEAR) / (LIVE_UI.TAG_FAR - LIVE_UI.TAG_NEAR));
        const on = k > 0.02 && place(t.el, x.x, LIVE_UI.TAG_UP, x.z, f.camera, f.THREE, f.view);
        if (on !== t.shown) { t.shown = on; t.el.hidden = !on; }
        if (on) t.el.style.opacity = (x.muted ? 0.45 : 1) * (0.25 + 0.75 * k);
        const r = !x.muted && x.react !== null && now - x.reactAt < LIVE_UI.BUBBLE_MS ? x.react : -1;
        if (r !== t.react) { t.react = r; t.bubble.hidden = r < 0; if (r >= 0) t.bubble.textContent = reactionWord(r); }
      }
      for (const [id, t] of U.tags) if (!seen.has(id)) { t.el.remove(); U.tags.delete(id); U.pass.delete(id); }
      if (!own.hidden) { if (now - U.ownReactAt > LIVE_UI.BUBBLE_MS) own.hidden = true; else if (!place(own, f.pose.x, LIVE_UI.TAG_UP + 0.2, f.pose.z, f.camera, f.THREE, f.view)) own.style.transform = 'translate(-999px,-999px)'; }
      const barOn = U.inPark && client.state === 'live' && client.count > 1;
      if (barOn !== !bar.hidden) { bar.hidden = !barOn; if (!barOn) setPick(false); }
      return U.list;
    },
    /* the car the tandem reads: the nearest other that is sliding, as { x, z, yaw, wvx, wvz, sliding }, or null */
    tandem(pose) {
      let best = null, bd = Infinity;
      for (const x of U.list) { if (!(x.flags & 1)) continue; const d = Math.hypot(x.x - pose.x, x.z - pose.z); if (d < bd) { bd = d; best = x; } }
      return best;
    },
    /* said once a tandem has held a moment; at most again after a gap */
    tandemFrame(mult, dt) {
      if (mult > 1) { U.tandemT += dt; U.tandemOff = 0; if (U.tandemT >= LIVE_UI.TANDEM_SAY && !U.tandemSaid) { U.tandemSaid = true; U.said++; hud.notice(tr('live.tandem'), 'tandem'); } }
      else { U.tandemT = 0; U.tandemOff += dt; if (U.tandemOff >= LIVE_UI.TANDEM_GAP) U.tandemSaid = false; }
    },
    horn, react,
    /* the reactions' button and their picker lent to a race with another person (versus/mode.js), without the horn: fn(n) sends one, and null gives them back */
    lend(fn) { U.lent = fn || null; bar.classList.toggle('lent', !!fn); if (U.lent || !U.active) { bar.hidden = !fn; setPick(false); } },
    /* the probes (game/test/zh/coverage.js): the count and a room's events shown as the room would, with no room */
    probe: { count: n => showCount(n), event: ev => { const was = U.inPark; U.inPark = true; onEvent(ev); U.inPark = was; } },
  };
  function clearAll() {
    for (const t of U.tags.values()) t.el.remove();
    U.tags.clear(); U.pass.clear(); U.list = []; own.hidden = true; bar.hidden = true; setPick(false);
    const sc = o.others && o.others(); if (sc) sc.clear();
  }
}
