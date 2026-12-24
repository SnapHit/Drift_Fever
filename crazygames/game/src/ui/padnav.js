/* THE MENUS BY GAMEPAD (CrazyGames readiness, 14 November 2026). Every
   screen is buttons carrying data-action, rebuilt whole on each action,
   so this keeps a focus by the button's action and argument, not by its
   element, and finds it again after a rebuild.

   D-pad or left stick moves the focus to the nearest button that way; A
   presses it; B goes back (the screen's back arrow, or MENU on the
   results). In a run, the back button (select, view, share) leaves for
   the title, or skips the first run's prompts while they show. The ring
   is drawn only once a pad has been used and goes when a pointer or a
   key is, so a mouse or touch player never sees it.

   update(t, pads) is called once a frame by the host with the time in
   ms; pads defaults to navigator.getGamepads(), and the probes pass
   their own. owns() is true while the pad is the menus' device, when
   the host leaves the face buttons to this and not to "go again". */
export const PADNAV = {
  STICK: 0.55,        // stick deflection that counts as a direction
  REPEAT_FIRST: 380,  // ms a held direction waits before it repeats
  REPEAT: 150,        // ms between repeats after that
  ACROSS: 2.2,        // how much dearer a pixel off the axis is than one along it, choosing the next button
};

/* THE MENUS BY KEYBOARD (8 December 2026, the author after a desktop
   play: "we're currently forcing the player to switch from using keys to
   using their mouse ... we need to make it all key-based more like
   regular PC gaming"). The same ring and the same moves as a pad: the
   arrows or W A S D move it, ENTER or SPACE presses, ESC or BACKSPACE
   goes back. Out of the menus ESC goes to the title (o.onEscape), even
   over a first run's key prompts, which a pad's back button skips. On a
   desktop (a fine pointer) the ring shows on each menu
   from the start, on its main button, until the mouse is used; a key
   brings it back. A text field keeps its keys. */
export const KEYNAV = {
  dir: { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' },
  press: { Enter: 1, NumpadEnter: 1, Space: 1 },
  back: { Escape: 1, Backspace: 1 },
  tab: { KeyQ: -1, KeyE: 1 },   // the tabs (briefs/MENUS.md): the career's chapters, the garage's sections; a pad's shoulders do the same (PADNAV_TAB)
};
const PADNAV_TAB = { 4: -1, 5: 1 };   // LB and RB on a standard pad

/* THE MENUS (briefs/MENUS.md, 8 December 2026): the ring is the chosen
   row's bar, one look whatever the device; a mouse moving over a row
   chooses it (as a pointer does in a game's menus), a touch never shows
   it. Which device last spoke is kept on the screens' element
   (data-dev: keys, pad or touch) for the key legend, and the chosen row
   is announced ('menufocus', the button or null) so its detail follows. */

export function createPadNav(screensEl, opts) {
  const o = opts || {};
  let active = false, key = null, cur = null, dir = null, dirT = 0, repeats = 0, mouse = false, shut = false;
  const was = { a: true, b: true, back: true, tab: 0 };   // held at the start counts as already pressed
  const drop = () => { if (active) { active = false; paint(null); } };
  const desk = () => { try { return matchMedia('(pointer: fine)').matches; } catch (e) { return false; } };
  const dev = d => { if (screensEl.dataset.dev !== d) screensEl.dataset.dev = d; };
  const rowAt = e => { const b = e.target && e.target.closest ? e.target.closest('button[data-action]') : null; return b && screensEl.contains(b) && !b.disabled ? b : null; };
  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') { mouse = true; dev(desk() ? 'keys' : 'touch'); const b = rowAt(e); if (b && open()) { active = true; key = keyOf(b); paint(b); return; } }
    else dev('touch');
    drop();
  }, { capture: true, passive: true });
  /* a button reached by the Tab key is the chosen one, so ENTER presses what has the browser's focus */
  screensEl.addEventListener('focusin', e => { const b = rowAt(e); let kb = false; try { kb = !!b && b.matches(':focus-visible'); } catch (x) {} if (!kb || b === cur) return; active = true; key = keyOf(b); paint(b, true); });
  /* a mouse moving over a row chooses it. One lying still does not: a screen rebuilt by a key puts a new row under it, which the browser reports as entered, and ENTER pressed twice on the race's track then made a race (25 December 2026) */
  const at = { x: null, y: null }, moved = e => { const m = e.clientX !== at.x || e.clientY !== at.y; at.x = e.clientX; at.y = e.clientY; return m; };
  for (const t of ['pointermove', 'pointerdown']) window.addEventListener(t, e => { if (e.pointerType === 'mouse') moved(e); }, { capture: true, passive: true });
  screensEl.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || !moved(e)) return; const b = rowAt(e); if (!b || b === cur) return; mouse = true; active = true; key = keyOf(b); paint(b, true); }, { passive: true });
  window.addEventListener('keydown', e => {
    const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT');
    if (typing || e.altKey || e.ctrlKey || e.metaKey) return;
    const d = KEYNAV.dir[e.code], press = KEYNAV.press[e.code], back = KEYNAV.back[e.code];
    if (!open()) {
      if (e.code === 'Escape' && !e.repeat && (o.onEscape || o.onBack)) { e.preventDefault(); (o.onEscape || o.onBack)(); }
      return;
    }
    const tab = KEYNAV.tab[e.code];
    if (d || press || back || tab) dev('keys');
    if (tab && !e.repeat && stepTab(tab)) { e.preventDefault(); e.stopPropagation(); return; }
    if (!d && !press && !back) return;
    /* the menus own these keys: nothing below (the car's keys, "go again") sees them */
    e.preventDefault(); e.stopPropagation(); mouse = false;
    if (!active || !cur || !cur.isConnected) { active = true; paint(resolve(buttons())); if (d) return; }   // the first key on a menu shows the ring where it is
    if (d) { move(d); return; }
    if (e.repeat) return;
    if (press) { if (!o.canPress || o.canPress()) { const b = resolve(buttons()); if (b) b.click(); } return; }
    if (back) goBack();
  }, { capture: true });
  /* the next or the previous tab, round the end */
  function stepTab(step) {
    const tabs = [...screensEl.querySelectorAll('.tabs .tab[data-action]')].filter(b => !b.disabled && b.offsetParent !== null);
    if (tabs.length < 2) return false;
    const i = Math.max(0, tabs.findIndex(b => b.classList.contains('on')));
    const was = key && cur && cur.isConnected && cur.classList.contains('tab');
    tabs[(i + step + tabs.length) % tabs.length].click();
    if (active) { if (was) key = null; paint(resolve(buttons())); }
    return true;
  }
  function goBack() {
    const b = screensEl.querySelector('button.back') || screensEl.querySelector('.results button[data-action="title"]');
    if (b && !b.disabled) { key = null; b.click(); }
  }

  const keyOf = b => b.dataset.action + '|' + (b.dataset.arg || '');
  const open = () => screensEl.classList.contains('on');
  function buttons() {
    return [...screensEl.querySelectorAll('button[data-action]')].filter(b => !b.disabled && b.offsetParent !== null);
  }
  function paint(b, hover) {
    if (cur && cur !== b) cur.classList.remove('padfocus');
    const was = cur;
    cur = b;
    if (b) { b.classList.add('padfocus'); if (!hover && b.scrollIntoView) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (b !== was || !b) screensEl.dispatchEvent(new CustomEvent('menufocus', { detail: b }));
  }
  /* the focused button on this screen as it stands: the one with the kept
     key, else the screen's main button, else its first that is not the
     back arrow */
  function resolve(list) {
    if (shut) { shut = false; if (screensEl.querySelector('.results')) key = null; }   // a run's results start on their next step, never on the button that began the run (23 December 2026: GO AGAIN pressed, then a star won, and the ring stood on GO AGAIN)
    let b = key && list.find(x => keyOf(x) === key);
    if (!b) b = list.find(x => x.classList.contains('primary')) || list.find(x => x.classList.contains('def')) || list.find(x => x.closest('.list')) || list.find(x => !x.classList.contains('back') && !x.classList.contains('tab')) || list[0] || null;
    key = b ? keyOf(b) : null;
    return b;
  }
  function move(d) {
    const list = buttons(), from = resolve(list);
    if (!from) return;
    const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bestS = Infinity;
    for (const b of list) {
      if (b === from) continue;
      const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
      const along = d === 'left' ? -dx : d === 'right' ? dx : d === 'up' ? -dy : dy;
      const across = Math.abs(d === 'left' || d === 'right' ? dy : dx);
      /* a button overlapping this one on the cross axis is "that way" however little it leads */
      const overlap = d === 'left' || d === 'right' ? q.bottom > r.top + 1 && q.top < r.bottom - 1 : q.right > r.left + 1 && q.left < r.right - 1;
      if (along <= 1 || !overlap && across > along * 2) continue;
      const s = along + across * PADNAV.ACROSS;
      if (s < bestS) { bestS = s; best = b; }
    }
    if (best) { key = keyOf(best); paint(best); } else paint(from);
  }

  function read(pads) {
    const out = { dir: null, a: false, b: false, back: false, any: false };
    for (const p of pads || []) {
      if (!p || !p.buttons) continue;
      const btn = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5));
      const x = (p.axes && p.axes[0]) || 0, y = (p.axes && p.axes[1]) || 0, T = PADNAV.STICK;
      let d = btn(14) ? 'left' : btn(15) ? 'right' : btn(12) ? 'up' : btn(13) ? 'down' : null;
      if (!d && (Math.abs(x) > T || Math.abs(y) > T)) d = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
      if (d && !out.dir) out.dir = d;
      out.a = out.a || btn(0); out.b = out.b || btn(1); out.back = out.back || btn(8);
      for (const k in PADNAV_TAB) if (btn(+k)) out.tab = PADNAV_TAB[k];
    }
    out.any = !!out.dir || out.a || out.b || out.back || !!out.tab;
    return out;
  }

  function update(t, pads) {
    let list;
    try { list = pads || (navigator.getGamepads ? navigator.getGamepads() : []); } catch (e) { list = []; }
    const p = read(list);
    const edge = { a: p.a && !was.a, b: p.b && !was.b, back: p.back && !was.back, tab: p.tab && p.tab !== was.tab ? p.tab : 0 };
    was.a = p.a; was.b = p.b; was.back = p.back; was.tab = p.tab || 0;
    if (p.any) dev('pad');
    if (open() && !active && !mouse && desk()) { active = true; paint(resolve(buttons())); }   // a desktop's menus show the ring from the start (KEYNAV above)
    if (!open()) {
      shut = true; dir = null; if (cur) paint(null);
      if (edge.back && o.onBack) { active = true; o.onBack(); }
      return;
    }
    if (p.any && !active) {
      /* the first touch of the pad on a screen only shows the ring, on the
         main button; it presses nothing but a shoulder's tab */
      active = true; dir = p.dir; dirT = t; repeats = 0; paint(resolve(buttons()));
      if (edge.tab) stepTab(edge.tab);
      return;
    }
    if (!active) return;
    if (!cur || !cur.isConnected) paint(resolve(buttons()));   // the screen was rebuilt
    if (p.dir !== dir) { dir = p.dir; dirT = t; repeats = 0; if (dir) move(dir); }
    else if (dir && t - dirT >= (repeats ? PADNAV.REPEAT : PADNAV.REPEAT_FIRST)) { dirT = t; repeats++; move(dir); }
    if (edge.tab) stepTab(edge.tab);
    else if (edge.a && (!o.canPress || o.canPress())) { const b = resolve(buttons()); if (b) b.click(); }
    else if (edge.b) goBack();
  }

  return { update, owns: () => active && open(), get active() { return active; }, get key() { return key; },
    /* for the probes: put the focus on a button by its key */
    focus(k) { key = k; active = true; paint(resolve(buttons())); } };
}
