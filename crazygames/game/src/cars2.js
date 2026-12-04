/* EVERY CAR ON ROUND 2'S HANDLING (briefs/ALL-CARS.md, 4 December
   2026), by the author's word: round 2 fixed the starter for a thumb
   (FIRST in tune.js) and the park's loan drives on it, but every car a
   player buys still had the old held button and walls that stop it
   dead. With ?cars=2 the four paid cars, driven by the player on Easy
   or on the slider and pedals, get FIRST over the car as the garage
   tunes it, and CARS2's own numbers over that where a car needs them
   (physics/profile.js handlingFor), with their own handling revisions
   (CARS2.REV, garage/roster.js carRev) so neither handling replays the
   other's ghosts. Only with round 2 itself on (first.js): ?first=1 is
   the game before round 2, every car included.

   Behind the switch until the author has played it: without it every
   car is main's to the bit. Off in Node, where there is no page to ask;
   the probes reach the handling directly (roundTwoTune in
   physics/profile.js). */
const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();

export const CARS2_ON = !!query && query.get('cars') === '2';
