# Brief: two phone layout faults the probes already see

19 December 2026, by the author's word ("start it immediately"), for
new players on phones. Small and bounded: about an hour. Read
`crazygames/CLAUDE.md` (the top sections, the 7 December iPhone entry
and the last few Status entries) first.

Work on the local branch `crazygames-fit` in its own worktree. **Never
push.** Commit locally after every working step.

## 1. The live park's reactions picker covers other controls

`iphone/fit.js` with `LIVE_QUERY=live=on` fails at 852x393, 874x402,
956x440 and 844x390 (phones on their side): the open picker overlaps
the speed readout, the restart button (R) and the list button. It fails
the same in English, Chinese and Spanish (`LANG_QUERY=lang=zh`,
`lang=es`). The picker's layouts are in `game/index.html` (`#lpick`,
`#livebar`; the 13 and 14 December Status entries say why each one is
shaped as it is). Fix it so the open picker overlaps nothing at every
size the probe uses, in all three languages, and still opens close to
its button (`live/buttons.js` measures the gap, at most 16 px) and
clear of the car (the rule: a control may stand beside the car, never
on it). Hiding a readout while the picker is open is allowed, as the
short landscape layout already hides `#park` and `#toBeat`; covering a
button a thumb may want is not.

## 2. A race's results run off a small iPhone held sideways

At 568x270 (an iPhone SE on its side in Safari) the race results'
right panel runs off the right edge, in English too ("BEST MARGIN" is
cut). Every button and every line must be inside the screen and its
safe area, with no scrolling, at every size `iphone/fit.js` uses, in
all three languages. Shorter words are fine; no text under 12 px.

## Measure

- `iphone/fit.js` (and with `LIVE_QUERY=live=on`) at the failing sizes
  in all three languages while iterating; the full run once at the end
  in English with live on. The race countdown's "total" flake is known
  and not yours, but name it if it shows.
- `live/buttons.js` (24 checks), `live/together.js`, `menus/check.js`,
  `newplay/runfit.js`, `ready/sizes.js`.
- `baseline/handling.js` and `park/same.js` unchanged.
- Known answer for each fix: the probe fails on 06e02c7 at the size
  that was broken.
- Before and after pictures of both at the sizes that were broken, in
  `review/phonefit/`, and a short `review/phonefit/REPORT.md`. A Status
  entry at the end of `crazygames/CLAUDE.md`. Do not touch `RESET.GEN`.
