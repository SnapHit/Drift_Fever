/* THE NEW PLAYER'S SWITCHES (briefs/NEW-PLAYER.md, 29 November 2026),
   by the author's word after sharing the game drew no positive feedback.
   **All three are the default since 30 November 2026**, by his word
   after playing them on his phone ("definitely the way forward"). Each
   one's old state is still on the address, and with all three the game
   is the one before the round:

   ?start=title  the first visit opens on the title, not driving in the
                 stunt park in the loaned drift build (NEWPLAY.LOAN)
   ?map=0        no corner map (ui/map.js)
   ?pads=1       touch on the three buttons, not the steering slider and
                 the GO and BRAKE pedals (input/pads.js, NEWPLAY.PADS)
   (?start=park, ?map=1 and ?pads=2 still mean on.)

   Off in Node, where there is no page to ask. Presentation and input
   only, except the pedals' handling profile (physics/profile.js), which
   only a run driven by the slider ever reads. */
const query = (() => { try { return typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; } catch (e) { return null; } })();

export const START_PARK = !!query && query.get('start') !== 'title';
export const MAP_ON = !!query && query.get('map') !== '0';
export const PADS_ON = !!query && query.get('pads') !== '1';
