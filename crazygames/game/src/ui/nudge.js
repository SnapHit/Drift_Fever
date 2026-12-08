/* NUDGES THAT GIVE UP (9 December 2026, the author: "we also need to
   cater to players who don't actually want to rotate their phones or go
   fullscreen on desktop or mobile. If we nudge them indefinitely we're
   only going to annoy them").

   The full screen button's pulse (in the HUD and on the title) and the
   turn-your-phone icon share one allowance a visit: they show for
   NUDGE_LIMIT.SECONDS, counted only while one of them is on the screen,
   then they go still (the turn icon goes). The one line (ui/hud.js
   NUDGE) still comes once a visit after its 20 s, as the author asked
   on 6 December, and then nothing more is said that visit.

   A visit whose allowance ran out without the player going full screen
   or turning the phone is one declined. After NUDGE_LIMIT.VISITS
   declined visits on a device the game asks nothing there again: no
   pulse, no turn icon, no line. Going full screen or turning the phone
   clears the count. It is kept on the device (driftfever.cg.nudge),
   every access in try/catch, so with no storage it gives up each visit
   after its seconds and asks again on the next. */
export const NUDGE_LIMIT = { SECONDS: 12, VISITS: 3, KEY: 'driftfever.cg.nudge' };

const st = { t: 0, over: false, declined: 0, counted: false, took: false };
try { const v = JSON.parse(localStorage.getItem(NUDGE_LIMIT.KEY) || 'null'); if (v && v.declined > 0) st.declined = v.declined | 0; } catch (e) { /* no storage: ask each visit, briefly */ }
const save = () => { try { localStorage.setItem(NUDGE_LIMIT.KEY, JSON.stringify({ declined: st.declined })); } catch (e) {} };
const root = () => { try { return document.documentElement; } catch (e) { return null; } };
function goStill() {
  const r = root(); if (!r) return;
  r.classList.add('nudge-over');   // index.html: the turn icon goes, no pulse anywhere
  try { for (const b of document.querySelectorAll('.nudge')) b.classList.remove('nudge'); } catch (e) {}
}
if (st.declined >= NUDGE_LIMIT.VISITS) { st.over = true; const r = root(); if (r) r.classList.add('nudge-over'); }

/* may a pulse or the turn icon show now */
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
/* the player went full screen or turned the phone */
export function nudgeTaken() {
  if (st.took) return;
  st.took = true;
  if (st.declined) { st.declined = 0; save(); }
}
/* for the probes */
export function nudgeState() { return { ...st }; }
