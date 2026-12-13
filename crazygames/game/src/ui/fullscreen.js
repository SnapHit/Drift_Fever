/* FULL SCREEN. The Fullscreen API on the whole page, with the webkit
   prefix for older Safari and Chromium. Not every browser offers it (an
   iPhone's Safari does not, for anything but video), so the buttons are
   shown only where it works, and never inside another page's frame.
   Entering must happen inside a tap. */
import { t, onLang } from '../i18n/index.js';
const doc = document, root = document.documentElement;

export function fullscreenSupported() {
  /* inside another page's frame (CrazyGames' player) there is no button:
     their player has its own, and their rules allow no other */
  try { if (window.self !== window.top) return false; } catch (e) { return false; }
  try { return !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled) && !!(root.requestFullscreen || root.webkitRequestFullscreen); } catch (e) { return false; }
}
/* AN IPHONE'S SAFARI (7 December 2026, a play tester on an iPhone, and
   most phone players are): it gives a page no full screen, so the button
   used to be hidden there and the game played under Safari's bars. A
   page added to the Home Screen opens without them (the
   apple-mobile-web-app-capable line in index.html), so there the button
   shows how. navigator.standalone is Safari's own: false in the browser,
   true opened from the Home Screen, missing everywhere else. */
export function homeScreenHelp() {
  try { if (window.self !== window.top) return false; } catch (e) { return false; }
  try { return navigator.standalone === false && !fullscreenSupported(); } catch (e) { return false; }
}
/* the button shows where either works */
export function fullscreenAvailable() { return fullscreenSupported() || homeScreenHelp(); }

/* the card's words are in the language's table (src/i18n/en.js 'home.*'); the Share icon sits where {share} is */
const SHARE_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const HOME = {
  get TITLE() { return t('home.title'); },
  get STEPS() { return [t('home.step1', { share: SHARE_ICON }), t('home.step2'), t('home.step3')]; },
  get NOTE() { return t('home.note'); },
  get CLOSE() { return t('home.close'); },
};
/* a card built in one language is built again in another */
onLang(() => { const b = doc.getElementById('homehelp'); if (b) b.remove(); });
function showHomeScreenHelp() {
  let box = doc.getElementById('homehelp');
  if (!box) {
    box = doc.createElement('div'); box.id = 'homehelp';
    box.innerHTML = '<div class="card"><b class="t">' + HOME.TITLE + '</b><ol>' + HOME.STEPS.map(s => '<li>' + s + '</li>').join('') + '</ol><p>' + HOME.NOTE + '</p><small>' + HOME.CLOSE + '</small></div>';
    const close = e => { e.stopPropagation(); e.preventDefault(); box.hidden = true; };
    box.addEventListener('pointerdown', close); box.addEventListener('touchstart', close, { passive: false });
    doc.body.appendChild(box);
  }
  box.hidden = false;
  try { root.dataset.homehelp = 'seen'; } catch (e) {}   // the HUD's button stops pulsing once it has been read (ui/hud.js nudge)
}

export function isFullscreen() { return !!(doc.fullscreenElement || doc.webkitFullscreenElement); }

export function toggleFullscreen() {
  if (!fullscreenSupported() && homeScreenHelp()) { showHomeScreenHelp(); return; }
  try {
    if (isFullscreen()) {
      const p = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen && doc.webkitExitFullscreen();
      if (p && p.catch) p.catch(() => {});
    } else {
      const p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen && root.webkitRequestFullscreen();
      if (p && p.then) p.then(lockEscape, () => {}); else lockEscape();
    }
  } catch (e) { /* refused: the game plays on in the page */ }
}

/* ESC STAYS THE GAME'S IN FULL SCREEN (8 December 2026, the author on a
   desktop: ESC out of the garage also took him out of full screen, and he
   had to choose it again). In full screen the browser keeps ESC for
   itself and the page never hears it; the Keyboard Lock API, open only
   while a page's own full screen is on, hands it to the page, and the
   player leaves full screen by holding ESC for two seconds, as the
   browser itself says. Chromium has it (Chrome, Edge, Opera); Firefox and
   Safari do not, and there ESC still leaves full screen as before. Chrome
   planned a permission prompt for it from version 131 and then did not
   launch it (developer.chrome.com/blog/keyboard-lock-pointer-lock-permission,
   updated 17 March 2026, read 8 December 2026). The lock ends with full
   screen by itself. */
export function lockEscape() {
  try {
    const k = navigator.keyboard;
    if (k && typeof k.lock === 'function' && isFullscreen()) { const p = k.lock(['Escape']); if (p && p.catch) p.catch(() => {}); }
  } catch (e) { /* not offered: ESC leaves full screen, as before */ }
}

/* calls fn(isFullscreen) whenever it changes */
export function onFullscreenChange(fn) {
  const h = () => fn(isFullscreen());
  doc.addEventListener('fullscreenchange', h);
  doc.addEventListener('webkitfullscreenchange', h);
}

/* the icon: four corners out, or in when already full screen */
export function fullscreenIcon(on) {
  const d = on
    ? 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5'
    : 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
  return `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
