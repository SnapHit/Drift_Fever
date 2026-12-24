/* THE HUD OF A RACE WITH ANOTHER PERSON (briefs/VERSUS.md, Screens): the
   place, large, and the gap in seconds; the boost as it fills and as it
   fires; the other's name over their car, or at the edge of the screen
   with the metres when it is out of sight; one quiet line for news. No
   points: they are added up out of sight and only make coins.
   It stands in the band above the road where a run's score does, and
   #hud.versus (index.html) takes the score and its callouts away. Plain
   DOM, touched only when something changes. */
import { t, onLang } from '../i18n/index.js';
import { reactionWord } from '../live/ui.js';

const EDGE = 34, TAG_UP = 2.3, SAY = 2.6, BUBBLE = 2200;

export function createVersusHud(hud) {
  const el = document.createElement('div');
  el.id = 'vrace'; el.hidden = true;
  el.innerHTML = '<div id="vrTop"><b id="vrPlace"></b><span id="vrGap"></span></div><div id="vrBoost"><i></i><b></b></div><div id="vrSay" hidden></div>';
  hud.el.appendChild(el);
  const bub = document.createElement('div'); bub.className = 'lbubble vrbub'; bub.hidden = true; hud.el.appendChild(bub);
  const mine = document.createElement('div'); mine.className = 'lbubble vrbub own'; mine.hidden = true; hud.el.appendChild(mine);
  const q = s => hud.el.querySelector(s), place = q('#vrPlace'), gap = q('#vrGap'), box = q('#vrBoost'), bar = q('#vrBoost i'), word = q('#vrBoost b'), say = q('#vrSay'), tag = q('#tag'), tagName = q('#tagName'), tagMore = q('#tagMult'), arrow = q('#arrow'), arrowD = q('#arrowD'), count = q('#count');
  const S = { on: false, place: '', gap: '', k: -1, mode: '', sayT: 0, hold: false, tag: null, arrow: null, name: '', bubT: 0, mineT: 0, gapT: 0, half: 0 };
  const label = () => { word.textContent = t('hud.boost'); S.place = ''; S.gap = ''; };
  label(); onLang(label);
  let V = null;
  function put(e, x, y) { e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)'; }
  return {
    el, state: S,
    /* on: { name, more (a word beside it: RECORDED, or a rival's), alone (practice: no place) } or null */
    set(o) {
      S.on = !!o; el.hidden = !o; hud.el.classList.toggle('versus', !!o); hud.el.classList.toggle('vsalone', !!(o && o.alone));
      tag.hidden = true; arrow.hidden = true; bub.hidden = true; mine.hidden = true; say.hidden = true; S.sayT = 0; S.hold = false; S.tag = null; S.arrow = null; S.k = -1; S.mode = ''; S.place = ''; S.gap = ''; S.gapT = 0; place.textContent = ''; gap.textContent = ''; box.className = '';
      if (o) { S.name = o.name || ''; tagName.textContent = S.name.toUpperCase(); tagMore.textContent = o.more ? o.more : ''; S.half = 0; }
    },
    /* one quiet line; hold: until the next one, or until it is taken away with '' */
    say(text, hold) { say.hidden = !text; say.textContent = text || ''; S.sayT = hold ? Infinity : SAY; S.hold = !!hold; },
    bubble(n, own) { const b = own ? mine : bub; b.textContent = reactionWord(n); b.hidden = false; if (own) S.mineT = BUBBLE; else S.bubT = BUBBLE; },
    /* every frame: f { place (1, 2 or 0), gap (s, or null), boost (versus/boost.js's state), foe (foe.js's frame, or null), counting, camera, THREE, view, pose, dt, done } */
    frame(f) {
      if (!S.on) return;
      if (S.sayT < Infinity && S.sayT > 0) { S.sayT -= f.dt; if (S.sayT <= 0) say.hidden = true; }
      const p = f.counting || !f.place ? '' : t(f.place === 1 ? 'race.first' : 'race.second');
      if (p !== S.place) { S.place = p; place.textContent = p; el.classList.toggle('second', f.place === 2); if (p) { place.classList.remove('pop'); void place.offsetWidth; place.classList.add('pop'); } }
      /* the gap, a few times a second so it can be read */
      S.gapT -= f.dt;
      if (S.gapT <= 0 || f.gap === null) { S.gapT = 0.2; const g = f.counting || f.gap === null || !f.place ? '' : f.gap < 0.05 ? t('vs.level') : t(f.place === 1 ? 'vs.ahead' : 'vs.behind', { s: f.gap.toFixed(1) }); if (g !== S.gap) { S.gap = g; gap.textContent = g; } }
      const b = f.boost;
      if (b) {
        const k = Math.round(Math.min(1, b.tank / b.max) * 100), mode = b.firing ? 'fire' : b.filling ? 'fill' : k > 6 ? 'has' : '';
        if (k !== S.k) { S.k = k; bar.style.transform = 'scaleX(' + (k / 100) + ')'; }
        if (mode !== S.mode) { S.mode = mode; box.className = mode; }
      }
      if (!V) V = new f.THREE.Vector3();
      const at = (o, up) => { const v = V.set(o.x, (o.y || 0) + up, o.z).project(f.camera); return { x: (v.x * 0.5 + 0.5) * f.view.w, y: (-v.y * 0.5 + 0.5) * f.view.h, in: v.z < 1 && Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98, vx: v.x, vy: v.y, back: v.z > 1 }; };
      if (S.mineT > 0) { S.mineT -= f.dt * 1000; const m = at(f.pose, 2.4); if (S.mineT <= 0 || !m.in) mine.hidden = S.mineT <= 0; if (m.in) put(mine, m.x, m.y); }
      const F = f.foe, away = !F || F.fade > 0.95 || f.done;
      if (away) { if (!tag.hidden) tag.hidden = true; if (!arrow.hidden) arrow.hidden = true; bub.hidden = true; return; }
      const o = at(F.pose, TAG_UP), low = f.view.h * 0.6;
      if (S.bubT > 0) S.bubT -= f.dt * 1000;
      if (o.in) {
        if (!arrow.hidden) arrow.hidden = true;
        tag.style.opacity = F.fade > 0.2 ? '0.5' : '';
        if (!S.half) { tag.hidden = false; S.half = tag.offsetWidth / 2 + 6; }   // measured once a name
        const tx = Math.max(S.half, Math.min(f.view.w - S.half, o.x));
        /* never over the count or the GO, which stand above the road on a phone upright: the name waits till they have gone (the card has said it) */
        let over = false; if (count && count.textContent) { const c = count.getBoundingClientRect(); over = c.width > 0 && tx + S.half > c.left && tx - S.half < c.right && o.y > c.top && o.y - 26 < c.bottom; }
        if (tag.hidden !== over) tag.hidden = over;
        put(tag, tx, o.y);
        if (S.bubT > 0) { bub.hidden = false; put(bub, Math.max(70, Math.min(f.view.w - 70, o.x)), o.y - 26); } else bub.hidden = true;
        return;
      }
      if (!tag.hidden) tag.hidden = true;
      if (f.counting) { if (!arrow.hidden) arrow.hidden = true; bub.hidden = true; return; }
      if (arrow.hidden) arrow.hidden = false;
      let ax = o.vx, ay = o.vy; if (o.back) { ax = -ax; ay = -ay; }
      const L = Math.hypot(ax, ay) || 1; ax /= L; ay /= L;
      /* behind the camera is most often behind the car: the arrow then stands at the nearer side, clear of the top row and of the pads */
      const hw = f.view.w / 2 - EDGE, hh = f.view.h / 2 - EDGE, sc = Math.min(hw / Math.max(1e-6, Math.abs(ax)), hh / Math.max(1e-6, Math.abs(ay)));
      const side = ax >= 0 ? 1 : -1, x = Math.abs(ax * sc) < hw * 0.6 ? f.view.w / 2 + side * hw : f.view.w / 2 + ax * sc, y = Math.max(f.view.h * 0.34, Math.min(low, f.view.h / 2 - ay * sc));
      arrow.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -50%)';
      arrow.firstElementChild.style.transform = 'rotate(' + Math.round(Math.atan2(ax, ay) * 180 / Math.PI) + 'deg)';
      const d = t('u.m', { n: Math.round(Math.hypot(F.pose.x - f.pose.x, F.pose.z - f.pose.z)) });
      if (d !== S.arrow) { S.arrow = d; arrowD.textContent = d; }
      if (S.bubT > 0) { bub.hidden = false; put(bub, Math.max(80, Math.min(f.view.w - 80, x)), y - 24); } else bub.hidden = true;
    },
  };
}
