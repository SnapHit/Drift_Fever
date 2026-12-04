/* EVERY CAR ON ROUND 2'S HANDLING (briefs/ALL-CARS.md, 4 December
   2026), by the author's word: round 2 fixed the starter for a thumb
   (FIRST in tune.js) and the park's loan drives on it, but every car a
   player buys still had the old held button and walls that stop it
   dead. Now the four paid cars, driven by the player on Easy
   or on the slider and pedals, get FIRST over the car as the garage
   tunes it, and CARS2's own numbers over that where a car needs them
   (physics/profile.js handlingFor), with their own handling revisions
   (CARS2.REV, garage/roster.js carRev) so neither handling replays the
   other's ghosts. Only with round 2 itself on (first.js): ?first=1 is
   the game before round 2, every car included.

   The default since 5 December 2026, by the author's word ("merge the
   changes to main so your latest updates become the default"): ?cars=1
   is every car as it was before, to the bit; ?cars=2 still means on.
   Off in Node, where there is no page to ask; the probes reach the
   handling directly (roundTwoTune in physics/profile.js), and their
   harness asks for cars=1 unless a probe names it. */
const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();

export const CARS2_ON = !!query && query.get('cars') !== '1';
