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
/* THE CLEAN FIRST MINUTE (4 December 2026), by the author's word after he
   played the park on his phone on its side and found messages over most
   of the middle of the screen inside 30 seconds: "the new player should
   be dropped into a completely clean and intuitive driving experience".
   The default; ?clean=1 is the game before it. Three things:
   - on touch, no prompts on a new player's first run of anything (GO,
     the slider and BRAKE explain themselves; braking finds its reverse
     by itself); a keyboard or a gamepad still learns its keys, which
     nothing on screen shows. No park tip for anyone. HOW TO PLAY on the
     title still runs the prompts.
   - one callout at a time, small, out of the road; a banked or lost chain
     is not said in words as well as shown, nor a park level as well as
     its readout says it (ui/hud.js, index.html body.clean).
   - the stunt park always drives the loaned drift build (NEWPLAY.LOAN),
     from the menu too: never the starter there.
   - a save that has only ever driven the park (its levels and coins, no
     run finished, nothing bought) still lands driving in the park, as a
     first visit does (loop/save.js parkOnly). */
export const CLEAN = !!query && query.get('clean') !== '1';
/* THE KEYBOARD AS THE PEDALS (6 December 2026, evening), by the author's
   word after he played on a desktop: "the car still goes by itself, i.e.
   it doesn't have any go or brake functions - we need to make the
   desktop experience consistent with the mobile experience". On a
   keyboard, W or Up is GO (the car rolls when it is let go) and SPACE,
   Shift, S or Down is BRAKE, on the pedals' own profile (NEWPLAY.PADS:
   BRAKE with steering holds a slide, BRAKE alone brakes and, held at a
   standstill, reverses). The steering keys never drive, as the slider
   does with AUTO GO: a keyboard has a finger free for W. Gamepads are as
   they were. ?keys=1 is the keyboard before it, the car driving itself. */
export const KEYS_PEDALS = !!query && query.get('keys') !== '1';
