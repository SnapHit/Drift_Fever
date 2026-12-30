/* THE SLIDER AND THE PEDALS (briefs/NEW-PLAYER.md priority 3, ?pads=2),
   touch only, in place of the three buttons (input/touch.js): at the
   bottom left a steering slider, whose knob follows the thumb from -1 to
   +1 and springs back to the centre when the thumb lets go; at the
   bottom right two pedals, big and labelled: BRAKE, which does what
   DRIFT / BRAKE does on the buttons (on its own it brakes, with steering
   it slides) and, held with the car stopped, reverses it (NEWPLAY.PADS
   BRAKE_REVERSE, physics/world.js), and GO, which holds the throttle
   (let go, the car rolls and slows). Keys and gamepads are unchanged.
   Labelled BRAKE / DRIFT until 30 November 2026, when the author asked
   for BRAKE alone.

   The same shape as createTouch, so input.js reads it the same way:
   read() gives steer (part steering, -1..1), handbrake, and go (the
   throttle the pedal holds). A thumb that lands on the slider keeps it,
   wherever it then moves, until it lifts; a thumb on the pedals can
   slide from one to the other without lifting, as on the buttons. Every
   tunable is in PADS and PEDALS below. */
import { t, onLang } from '../i18n/index.js';

export const PADS = {
  DEAD:     0.06,     // share of the slider's half either side of the centre that is no steering, so a thumb at rest on the knob does not steer
  CURVE:    1.6,      // the slider's share to this power is the steering, so half way is a gentle 0.33 and the end is full lock (1, straight, was tried first: the scripted strangers met 2.33 walls a lap, worst 12.7; at 1.6, 2, worst 6.7; game/test/newplay/pads.js)
  SPRING:   true,     // the knob back to the centre when the thumb lets go (the known answer turns it off: game/test/newplay/pads.js)
  /* STEERING DRIVES (6 December 2026, the first outside player's word,
     taken by the author: "steering having the accelerator built in. By
     default. And an option to toggle that off for people who use a
     different grip"; "for mobile play, go, brake, and steering is an
     uncomfortable grip ... sometimes you need to brake and hit go at the
     same time while steering"). While a thumb is on the slider, centred
     or not, the throttle is held as GO holds it, so the right thumb is
     free for BRAKE alone: steer and BRAKE is a slide with the throttle
     on, BRAKE with the slider centred slows the car, and BRAKE with the
     thumb off the slider and the car stopped still reverses. GO still
     drives on its own. The title's AUTO GO toggles it, a preference of
     the device (AUTO_GO_KEY, never the save); on unless set off. */
  AUTO_GO:     true,
  AUTO_GO_KEY: 'driftfever.cg.autogo',
};
/* where a thumb presses a pedal. Not in PADS: those are how the car is driven, and test/baseline/handling.js locks every one of them */
export const PEDALS = {
  REACH:    12,       // px past a pedal's edge that still press it, the nearer of the two (31 December 2026: upright the thumb rests on the line between them, and in the 8 px gap neither answered)
  FOOT:     60,       // a pedal that ends within this many px of the bottom of the screen is pressed all the way down to it (GO stood lower until that day, and a thumb that has learnt so must not find nothing there)
};
export const autoGoStored = () => { try { const v = window.localStorage.getItem(PADS.AUTO_GO_KEY); return v === null ? PADS.AUTO_GO : v !== '0'; } catch (e) { return PADS.AUTO_GO; } };

export function createPads(root, onActive, onRestart) {
  const el = document.createElement('div');
  el.id = 'pads';
  el.innerHTML = `
    <div class="slider" aria-label="steer: slide left and right"><i class="rail"></i><i class="mark l">&#9664;</i><i class="mark r">&#9654;</i><b class="knob"></b></div>
    <button type="button" class="brake" data-b="hb" aria-label="brake: drifts with steering, reverses when stopped"><span>BRAKE</span></button>
    <button type="button" class="go" data-b="go" aria-label="go: hold to drive"><span>GO</span></button>`;
  root.appendChild(el);
  /* the pedals' words in the chosen language (src/i18n/index.js), and again when it changes */
  const label = () => { const sl = el.querySelector('.slider'), br = el.querySelector('.brake'), go = el.querySelector('.go'); sl.setAttribute('aria-label', t('pad.steerAria')); br.setAttribute('aria-label', t('pad.brakeAria')); br.firstElementChild.textContent = t('pad.BRAKE'); go.setAttribute('aria-label', t('pad.goAria')); go.firstElementChild.textContent = t('pad.GO'); };
  label(); onLang(label);
  const slider = el.querySelector('.slider'), knob = el.querySelector('.knob');
  const pedals = { hb: el.querySelector('.brake'), go: el.querySelector('.go') };
  const held = { hb: 0, go: 0 };
  const pointers = new Map();          // pointerId -> 'slider', a pedal's name, or null
  let steer = 0, sliderPointer = null, shown = false;
  const opts = { spring: PADS.SPRING };
  let autoGo = autoGoStored(), goLit = false;
  function show() { if (!shown) { shown = true; el.classList.add('on'); } }
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) show();
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') show(); }, { passive: true });

  const inside = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  /* the pedal under a thumb at x, y, else the nearest within REACH px of it: a thumb that lands between the two, a little past an edge or below GO meant a pedal */
  function pedalAt(x, y) {
    let best = null, near = PEDALS.REACH;
    for (const k in pedals) {
      const r = pedals[k].getBoundingClientRect(), H = window.innerHeight, foot = r.bottom > H - PEDALS.FOOT ? H : r.bottom;
      const d = Math.max(0, r.left - x, x - r.right, r.top - y, y - foot);
      if (!d) return k;
      if (d < near) { near = d; best = k; }
    }
    return best;
  }
  /* the slider's value for a thumb at x: the knob's centre follows it, the dead middle and the curve applied */
  function steerAt(x) {
    const r = slider.getBoundingClientRect(), k = knob.getBoundingClientRect(), half = Math.max(1, (r.width - k.width) / 2);
    const raw = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / half));
    const a = Math.abs(raw), v = a <= PADS.DEAD ? 0 : Math.pow((a - PADS.DEAD) / (1 - PADS.DEAD), PADS.CURVE);
    return { raw, v: Math.sign(raw) * v, half };
  }
  function setSteer(x) { const s = steerAt(x); steer = Math.round(s.v * 1000) / 1000; knob.style.setProperty('--kx', (s.raw * s.half).toFixed(1) + 'px'); slider.classList.toggle('down', true); }
  function letGo() {
    sliderPointer = null; slider.classList.remove('down');
    if (opts.spring) { steer = 0; knob.style.setProperty('--kx', '0px'); }
  }
  function recount() {
    held.hb = 0; held.go = 0;
    for (const v of pointers.values()) if (v === 'hb' || v === 'go') held[v] = 1;
    for (const k in pedals) pedals[k].classList.toggle('down', !!held[k]);
  }
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    let name = null;
    if (sliderPointer === null && inside(slider.getBoundingClientRect(), e.clientX, e.clientY)) { name = 'slider'; sliderPointer = e.pointerId; setSteer(e.clientX); }
    else name = pedalAt(e.clientX, e.clientY);
    if (name === null && e.pointerType === 'mouse') return;
    pointers.set(e.pointerId, name);
    try { el.setPointerCapture(e.pointerId); } catch (err) { /* capture is a nicety */ }
    recount(); onActive();
    e.preventDefault();
  });
  el.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    if (pointers.get(e.pointerId) === 'slider') { setSteer(e.clientX); onActive(); }
    else { const name = pedalAt(e.clientX, e.clientY); if (name !== pointers.get(e.pointerId)) { pointers.set(e.pointerId, name); recount(); onActive(); } }
    e.preventDefault();
  });
  const up = e => {
    if (!pointers.has(e.pointerId)) return;
    if (pointers.get(e.pointerId) === 'slider') letGo();
    pointers.delete(e.pointerId); recount(); onActive();
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  /* Safari's own back and forward swipes start at the screen's left and right edges; a touch that starts on the slider or a pedal is the game's (briefs/IPHONE.md; index.html keeps both 20 px from the edges as well) */
  el.addEventListener('touchstart', e => { if (e.target && e.target.closest && e.target.closest('.slider, button') && e.cancelable) e.preventDefault(); }, { passive: false });

  const restart = document.createElement('button');
  restart.id = 'restart';
  restart.type = 'button';
  restart.textContent = '↻';
  restart.setAttribute('aria-label', 'restart');
  restart.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); onRestart(); });
  root.appendChild(restart);

  const out = { steer: 0, throttle: 0, brake: 0, handbrake: 0, go: 0, auto: 0 };
  return {
    el, show, restartButton: restart, pads: true, opts,
    setVisible(v) { el.classList.toggle('hidden', !v); restart.classList.toggle('hidden', !v); if (!v) { pointers.clear(); letGo(); recount(); } },
    read() {
      out.steer = steer; out.throttle = 0; out.brake = 0;
      const auto = autoGo && sliderPointer !== null && !held.go;
      out.handbrake = held.hb ? 1 : 0; out.go = held.go || auto ? 1 : 0; out.auto = auto ? 1 : 0;
      if (auto !== goLit) { goLit = auto; pedals.go.classList.toggle('auto', auto); }   // GO lit while the slider drives, so the player sees why the car goes
      return out;
    },
    /* for the probes: a pedal by name ('go', 'hb', or the buttons' 'left' and 'right' as the slider's ends), and the thumb on the slider at a place along it, -1 to +1 of the knob's travel, as a finger would put it (null lets go): the steering is then what the slider makes of that place */
    press(name, down) {
      if (name === 'left' || name === 'right') { this.slide(down ? (name === 'left' ? -1 : 1) : null); return; }
      pointers.set('probe-' + name, down ? name : null); if (!down) pointers.delete('probe-' + name); recount(); onActive();
    },
    slide(v) {
      if (v === null || v === undefined) { if (sliderPointer === 'probe') letGo(); onActive(); return; }
      sliderPointer = 'probe';
      const r = slider.getBoundingClientRect(), k = knob.getBoundingClientRect(), half = Math.max(1, (r.width - k.width) / 2);
      setSteer(r.left + r.width / 2 + Math.max(-1, Math.min(1, v)) * half);
      onActive();
    },
    get steer() { return steer; },
    get autoGo() { return autoGo; },
    setAutoGo(v) { autoGo = !!v; try { window.localStorage.setItem(PADS.AUTO_GO_KEY, autoGo ? '1' : '0'); } catch (e) { /* no storage: this visit only */ } },
  };
}
