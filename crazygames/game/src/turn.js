/* THE TURN (6 December 2026, a new play tester: "Turning is pretty bad,
   I seem to always be crashing into walls"). The default since 7 December
   2026, by the author's word after he played it ("definitely an
   improvement and we should make that the default driving dynamic"), and
   part of the driving baseline since (game/test/baseline/handling.js);
   ?turn=1 is the game before it, to the bit (game/test/turn2/page.js),
   and ?turn=2 still means on. Off in Node, where there is no page to
   ask; the probes reach the numbers directly (TURN in tune.js, turnLayer
   in physics/profile.js, cruiseThrottle below).

   Measured (game/test/turn2/walls.js): since a turn bleeds no speed and a
   thumb on the slider holds the throttle, a newcomer reaches track 1's
   corners at 33 to 38 m/s, and the tyres turn a 34 to 39 m corner at no
   more than 23 to 25. Nothing he does on the way in sheds enough: the
   straights between the corners are 36 to 80 m, and BRAKE needs 44 m.
   Two things, neither of which ever slows the car:

   - THE CRUISE: the throttle the slider holds by itself (steering
     drives, AUTO GO) is full up to TURN.CRUISE.SPEED and eases to
     nothing over BAND above it, so on the slider alone the car gathers
     speed to a cruise and holds it; in a slide, and through a slide's
     boost, it is full as it always was. GO held is the whole throttle,
     as it always was: the pace is still there, on the pedal. On a
     keyboard on Easy the same: the car drives itself to the cruise, and
     W or Up (which did nothing) is the whole throttle.
   - THE HELD TURN'S GRIP (physics/vehicle.js, TURN_RADIUS): at speed a
     held steer on grip asks for a circle no wider than TURN_RADIUS, and
     the tyres are given the grip for it, up to TURN_GRIP_MAX times
     their own. Never in a slide: a drift is the baseline's, number for
     number. */
import { TURN } from './tune.js';

const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();

export const TURN_ON = !!query && query.get('turn') !== '1';

/* the throttle the car holds by itself with the switch, from the car's state alone (so a run replays: the tape keeps the throttle) */
export function cruiseThrottle(car, C) {
  C = C || TURN.CRUISE;
  if (car.drifting || car.boost > 0) return 1;
  return Math.max(0, Math.min(1, (C.SPEED + C.BAND - car.speed) / C.BAND));
}
