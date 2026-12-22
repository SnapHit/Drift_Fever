/* NUDGES THAT GIVE UP (9 December 2026, the author: "we also need to
   cater to players who don't actually want to rotate their phones or go
   fullscreen on desktop or mobile. If we nudge them indefinitely we're
   only going to annoy them").

   On a desktop the full screen button's pulse (in the HUD and on the
   title) shows for NUDGE_LIMIT.SECONDS a visit, counted only while it is
   on the screen, then goes still. On a phone held upright the same,
   with no words; on its side the pulse shows until the one line ("For
   the best experience, go full screen", once a visit at 20 s) has been
   said and has gone. Nothing asks a player to turn the phone (23
   December 2026: there was a turn icon and a line).

   A visit whose allowance ran out without the player going full screen
   is one declined. After NUDGE_LIMIT.VISITS declined visits on a device
   the game asks nothing there again: no pulse, no line. Going full
   screen clears the count. It is kept on the device
   (driftfever.cg.nudge), every access in try/catch, so with no storage
   it gives up each visit after its seconds and asks again on the next. */
export const NUDGE_LIMIT = { SECONDS: 12, VISITS: 3, KEY: 'driftfever.cg.nudge' };

const st = { t: 0, over: false, declined: 0, counted: false, took: false };
try { const v = JSON.parse(localStorage.getItem(NUDGE_LIMIT.KEY) || 'null'); if (v && v.declined > 0) st.declined = v.declined | 0; } catch (e) { /* no storage: ask each visit, briefly */ }
const save = () => { try { localStorage.setItem(NUDGE_LIMIT.KEY, JSON.stringify({ declined: st.declined })); } catch (e) {} };
const root = () => { try { return document.documentElement; } catch (e) { return null; } };
function goStill() {
  const r = root(); if (!r) return;
  r.classList.add('nudge-over');   // index.html: no pulse anywhere
  try { for (const b of document.querySelectorAll('.nudge')) b.classList.remove('nudge'); } catch (e) {}
}
if (st.declined >= NUDGE_LIMIT.VISITS) { st.over = true; const r = root(); if (r) r.classList.add('nudge-over'); }

/* may a pulse show now */
export function nudgeAllowed() { return !st.over; }
/* may the one line be said this visit (once, by ui/hud.js) */
export function nudgeLineAllowed() { return st.declined < NUDGE_LIMIT.VISITS; }
/* each frame: dt seconds, and whether a nudge is on the screen */
export function nudgeTick(dt, showing) {
  if (st.over || !showing || !(dt > 0 && dt < 0.25)) return;
  st.t += dt;
  if (st.t < NUDGE_LIMIT.SECONDS) return;
  st.over = true;
  if (!st.took && !st.counted) { st.counted = true; st.declined++; save(); }
  goStill();
}
/* a phone's nudges have run their course (ui/hud.js: on its side, the line has gone): stop, and count the visit declined unless the player took them */
export function nudgeFinish() {
  if (st.over) return;
  st.over = true;
  if (!st.took && !st.counted) { st.counted = true; st.declined++; save(); }
  goStill();
}
/* the player went full screen */
export function nudgeTaken() {
  if (st.took) return;
  st.took = true;
  if (st.declined) { st.declined = 0; save(); }
}
/* for the probes */
export function nudgeState() { return { ...st }; }
