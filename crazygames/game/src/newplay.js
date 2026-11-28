/* THE NEW PLAYER'S SWITCHES (briefs/NEW-PLAYER.md, 29 November 2026),
   by the author's word after sharing the game drew no positive feedback.
   Each is its own switch until he has played it; without all three the
   game is main's, every frame and every run.

   ?start=park   play first: a visitor with an empty save opens the page
                 driving in the stunt park, in the drift build fully
                 upgraded, on loan for the park (NEWPLAY.LOAN in tune.js)
   ?map=1        the corner map in every run and the park (ui/map.js)
   ?pads=2       on touch, a steering slider and GO and BRAKE / DRIFT
                 pedals (input/pads.js, NEWPLAY.PADS in tune.js)

   Off in Node, where there is no page to ask. Presentation and input
   only, except the pedals' handling profile (physics/profile.js), which
   only a run driven by the slider ever reads. */
const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();

export const START_PARK = !!query && query.get('start') === 'park';
export const MAP_ON = !!query && query.get('map') === '1';
export const PADS_ON = !!query && query.get('pads') === '2';
