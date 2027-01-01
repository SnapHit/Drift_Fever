# Drift Fever: the road to outstanding

Written 22 November 2026, the day CrazyGames rejected the game at Basic
Launch review ("The overall quality of the game does not yet meet the
expectations of our platform"). The author's decision the same day: keep
developing it until it succeeds. **Two things are fixed: it works
instantly in a browser, and it is called Drift Fever. Everything else is
open to change.**

## The five rounds agreed on 22 December 2026: read these first

From the independent market assessment (`claude/MARKET-ASSESSMENT.md` in
the project; the author: "Yes I agree to all of it"). They come before
anything below that has not been done. After each, he plays it on
driftfever.com before the next begins.

1. **Keep players and start seeing them.** Done 22 December. No more
   wipes, `?fresh=1` for testers, anonymous counts at `/live/stats`.
   Judged by: first visits that start a run; how many come back.
2. **A sharper first minute.** Done 22 December: one hook with one
   number, the race one press away, two laps in Rookie, a short title
   until the first star. Judged by: a first star inside two minutes; runs
   in a first visit.
   **Then, by his word on 23 December: upright is a way to play.** Done
   23 December. He plays upright himself. Nothing asks a player to turn
   the phone, the camera leans a little into the corner ahead, and the
   slider is wider. After he played it, 31 December: the lean cut to a
   sixth ("very jerky and unnatural") and GO made a full pedal, higher up.
3. **Competition.** Done 23 December: leaderboards on the daily track and
   all 24 career tracks, any run on them to race, generated names, and a
   link that challenges a friend to beat your run. Judged by: daily
   players who return.
4. **Back to the portals. Postponed by his word on 24 December 2026**,
   "until we have a half decent regular player count and have
   incorporated more objective feedback". CrazyGames and Poki, with
   rounds 1 to 3 in and measured. Ads: he accepts them on the portals,
   "part of the normal experience for players on portals" (23 December);
   driftfever.com keeps its "no ads". Upright play, which Poki asks for,
   is done.
5. **Shared tracks.** A board for every Track Lab code and a track of
   the week from players' codes.

**Put before round 4 on 24 December 2026, by his word: racing another
person** (`briefs/VERSUS.md`, `review/versus/REPORT.md`). Done 25
December: a friend by a link, a quick race against a recorded run while
a person is looked for, and a call to everybody free. The first across
the line wins, whatever the points say, and drifting earns the boost that
gets there. **The players choose the track since the same day**, his ask
after racing it himself: the host of a friend's race, the first to ask
for a rematch, and between strangers whoever has looked longer. Judged
by: races a day between two people, links opened out of links sent,
rematches. None of those is counted yet: the counts it needs are proposed
in the report and wait on his word.

**Agreed with him the same day: why about half of new visitors never
start a race** (`review/newvisitors/REPORT.md`, also
`claude/NEW-VISITORS.md` in the project). Looked into on 25 December.
Desktop visitors go before their first drift (10 of 18), Chinese phone
players at the three second hold (6 of 13), and whoever gets past the
steps races. Four faults found, and their fixes live the same morning by
his word: the keyboard's first step sent people backwards, NOW HOLD IT
did not count the drift being held, the page was empty until its last
file came, and one lost file left it empty for good. The report has the
counts from before them to compare with. **Waiting on his word:** offer
the race from the first second (recommended), and four more anonymous
counts. Then, with no decision in it: the game as one file instead of
120, a third off the wait on a slow line.

**Live since 30 December 2026, his ask: one question on the results.**
"What would you change?", eight answers to tap, after a player's third
finished race, in the three languages. Round 4 waits on "more objective
feedback", and this is where it comes from. The answers are counted at
`/live/stats`, and since 31 December, by his word, a few typed words may
follow one. What players say is gathered in `claude/PLAYER-FEEDBACK.md` in the
project, which also says how any Claude conversation reads the answers
in the site's own store, through his Cloudflare connector.

**What the first answers led to, live since 1 January 2027.** Two of the
first three said "Steering". A slide held with BRAKE ignored the other
direction; now it answers. SPACE and the arrows work through a Chinese
input method. The game says how a slide ends, tells a keyboard player to
let go of W before a tight corner, counts its tracks to 24 and, after
"Steering", asks what about it. His word with it: **"don't reset any
player's progress from now on"**, which the site's build now holds: it
refuses an update that would (`tools/keep.js`). Judged by: what is
tapped after "Steering" from here. **Waiting on his word:** Kestrow, the
first rival, is hard for a beginner. Scripted newcomers beat him 4 times
in 48, and he is offered after the first star.

**Waiting on his word after he has played it:** the rival races of the
career have the fault he would not have here: the first home can lose on
points.

## What the evidence says

Their email names no fault, so this is our own reading, with the
evidence for each point. None of it is confirmed by them.

**1. The game does not look like its cover.** The cover is our own car,
same shape, same wheels, drawn with glossy paint, reflections, a wet
track, floodlights and thick smoke. The game draws that car with nothing
to reflect: there is no environment lighting anywhere in the renderer
(no environment map, no reflection), so the paint reads flat and dark,
and most of the world is lit with a non reflective material. In a race
the car is about 8 per cent of the screen's width, the fields either
side are empty, and career track 1, the first thing a new player drives,
is at night. Their quality page asks that "the name and imagery on
CrazyGames should accurately reflect the gameplay", and our cover
promised a game we do not yet draw. (`review/start/` and
`brand/reference/` against `brand/art/`.)

The good news is in the same picture: the gap is light, paint, road,
smoke and camera, all things the renderer can do. The car's shape is
already the cover's.

**2. On a keyboard the driving is shallow.** The car drives itself:
the throttle is always on, there is no brake, and W, S, Up, Down, Space
and Shift all do the one DRIFT button. In a drift the assist holds the
angle for you. That suits thumbs on a phone. On a desktop, which is most
of CrazyGames' audience, the two leading driving games there both give
the player the car: PolyTrack ("WASD / arrow keys = drive", 8.9, 481K
likes, HTML5, low poly) and Drift Hunters (WASD or arrows, Space for the
handbrake, 9.3, 440K likes, Unity, desktop only). The physics already
models throttle, brake, weight transfer and a handbrake; the input layer
switches them off.

**3. The first minute is weak.** A reviewer gets a menu, then a night
track, prompts, and a small car that accelerates by itself. Their submit
page says players decide "in the first few minutes", and their FAQ says
accepted games have "a clear goal, smooth and polished gameplay, and
quick onboarding".

**4. Unknowns we can now measure.** Frame rate on a desktop graphics
card was never measured; `?bench=1` now does it on any device in 35
seconds. Sound quality against the leaders is untested by anyone but
the author. Whether six modes on the title help or scatter is untested
with strangers.

**What is already strong and stays:** loads in 2.6 MB (their QA tool
measured 0.5 MB before the first run), plays on phones, deterministic
physics with ghosts, 24 track career, six rivals, garage with
upgrades and cosmetics, stunt park, daily track, track lab, gamepad
menus, their SDK wired in.

## The target

**It looks like its cover, drives like a drift game on a keyboard, wins
a stranger over inside 60 seconds, and still loads in two.**

## The rounds

Each round is a brief in `briefs/`, built on its own branch by a
separate session, behind a switch on the address until the author has
played it, then made the default. One round's brief is written when the
round before has been played, not before.

**Round 1, in parallel:**

- **1A, the look** (`briefs/COVER-LOOK.md`). Light the world with an
  environment so everything reflects; clear coat paint, glass, chrome
  and rubber on the cars; a wet, reflective road with the lights in it;
  floodlight towers, light pools and a denser venue; thick lit smoke; a
  closer, lower camera; antialiasing; the first track and the title at
  floodlit dusk, as on the cover. Switch: `?look=2`. Measured against
  the cover side by side and by the bench on the author's devices.
- **1B, the controls** (`briefs/PRO-CONTROLS.md`). On a keyboard and a
  gamepad: throttle, brake and reverse, handbrake, steering, with a
  lighter assist so throttle and countersteer hold the slide. Touch
  stays exactly as it is, proved to the bit. Switch: `?controls=pro`,
  with three handling variants for the author to choose from by play.

**Round 2, the first minute.** A live title: the hero car drifting under
floodlights behind one big PLAY. Track 1 rebuilt as a place to learn to
drift by doing it, a star inside the first run, coins and a garage
moment inside three minutes, the rest of the game in view but not in the
way. Everything retuned to the new controls (star targets, rivals, park
levels) by the author's play. Optional, his call: first party counts on
driftfever.com (our own Worker, no outside service, no personal data) to
see where real visitors stop.

**Round 3, the sound.** Engine, gears, turbo, tyres on each surface,
impacts, music that fits, one mix. Better recordings may cost money: his
call.

**Round 4, competition.** A leaderboard for the daily track and every
career track, with the best run as a ghost to race, as PolyTrack does.
Needs a small backend on driftfever.com (Cloudflare, likely within the
free allowance): his call.

**Round 5, prove it and relaunch.** Five people who have never seen it
play on a desktop with a keyboard, watched, not helped. The bench on a
desktop, a phone, an iPhone and a 4 GB Chromebook. New covers and video
drawn by the game itself, so the imagery is honest. Then resubmit.
Their FAQ allows it "only if you've made clear improvements", and warns
that small changes get the same answer.

## Before resubmitting, all of these

1. Side by side, the game's own frame and the cover: the author says
   that is the game.
2. The bench: at least 60 fps median and under 5 per cent stutter on
   the default tier on the author's desktop and phone.
3. Of five strangers: four drift on purpose inside 30 seconds, four
   play five minutes unasked, four can say what the goal is.
4. No known bug in the first ten minutes.
5. Covers and video drawn from the game.

## Where it stands (30 November 2026)

- **The stunt park, live, is deployed and shut** since 11 December
  (`briefs/PARK-LIVE.md`): up to 11 players a room, other cars in their
  own looks with name tags, horn, six quick reactions, TANDEM! when two
  slide close, invite links, typed or generated names with a word list,
  mute, and solo whenever rooms are off. It opens when the author sets
  `ROOMS_OPEN` in Cloudflare (and switches the account to Workers Paid).
  Next: real people, on real phones.
- **Daily tracks tight and varied** since 9 December: each day draws a
  drift mix (tight, switchback or hairpins) and must have at least 3 or
  4 drift corners, nothing wider than 60 m and no straight over 120 m.
  Before, 40 days a year had no drift corner at all.
- **Polish** since 8 December, night: the music 20 per cent louder and
  the engine 20 per cent quieter, the best shape line no longer covers
  the card before a race, and the stunt park's outer wall banded red and
  white like the career's.
- **From his desktop play** since 8 December, evening: ESC stays the
  game's in full screen (Chrome, Edge), a NEW CAR nudge after races and
  on the title's Garage tile, an easier wall ride (a scrape is fine,
  10, 25 and 50 m), and the slalom marked with weaving arrows and no
  longer needing a drift chain.
- **Every menu row a tile** since 8 December, by his word: options
  read as buttons and the title's fill the panel.
- **New menus** since 8 December, from his GTA 6 photos
  (`briefs/MENUS.md`): a dark panel down the left with one amber bar on
  the chosen row, the world on the right, a detail panel for the chosen
  row, tabs for the career's chapters and the garage's sections (Q E,
  LB RB), and a key legend at the bottom right on a keyboard or pad.
  Upright on a phone the panel is the bottom half with 48 px rows.
  Measured: all nine menus at 28 sizes, 252 of 252 views clean.
- **Desktop by keys** since 8 December: ESC to the menu, arrows and
  W S through it, F for full screen, small key hints, and a pulsing
  full screen nudge on load.
- **Every car on `?turn=2`'s driving** since 7 December, by his word,
  and the stunt park's places spread out evenly; walls banded red and
  white so they read against the ground.
- **A turning fix for one tester, behind `?turn=2`** since 6 December
  (the default since 7 December),
  after Justin: "Turning is pretty bad, I seem to always be crashing into
  walls." Corners were met far faster than the tyres turn. With the
  switch, the slider's own throttle cruises at 117 km/h (GO gives the
  full pace) and a held turn at speed keeps a 34 m circle; scripted
  newcomers on the slider alone meet track 1's walls 3.67 times a lap
  against 7.67, and every one earns a star. Everyone else plays the
  baseline; his play decides whether it becomes the default.
- **Nothing over the car or the road ahead on a phone** since 7
  December (`briefs/IPHONE.md`), after Justin's iPhone: the live number
  sits under the total, a race's place under the lap, one message at a
  time in one place above the road, the slider and pedals clear of the
  car and of Safari's edge swipes, and the results fit without
  scrolling. Measured at 28 iPhone and Android sizes: 3,576 findings
  before, none after. Not yet seen on a real iPhone.
- **The stunt park is 681 by 640 m** since 7 December, after he crashed
  past the speed trap: 320 m of floor beyond the trap (the loan needs
  264 m to stop from gold) and 150 m beyond everything else. Scripted
  newcomers meet the outer wall a quarter as often as in the park of 6
  December.
- **Guided goals in the park** since 6 December, after three play
  testers could not tell what to do there: one plain goal at a time
  (the gate, a slide, the donut pillar, then the career arch), with an
  arrow, the distance and a beam of light on the target, and coins for
  each.
- **From the second play tester** since 6 December: GO smaller and
  BRAKE bigger, a parked donut no longer farms the park's coins, the
  park says what it is for until the career starts, and a phone held
  upright shows a pulsing turn-to-landscape icon.
- **The driving is locked as the baseline** since 6 December, by his
  word after playing it: "plays brilliantly and feels like balanced
  drifting now". Any later change to it is measured against it and
  needs his word (`CLAUDE.md`, `test/baseline/handling.js`).
- **Steering drives** since 6 December, from the first outside
  player's feedback: on touch a thumb on the slider holds the throttle,
  so the other thumb only brakes; AUTO GO on the title turns it off.
  Scripted newcomers do worse with it (they cannot ease off), so real
  players decide.
- **The stunt park is 30 per cent bigger each way** since 6 December,
  the room added round the edges: scripted newcomers meet its outer wall
  a third as often.
- **The CAREER arch is lit** since 6 December: pulsing yellow arrows on
  the floor run to it, and the floor before it says DRIVE THROUGH THE
  ARCH TO START YOUR CAREER.
- **A new player's starter is amber**, the park car's colour, from the
  first career run, since 6 December.
- **Turning no longer slows the car** since 6 December, by his word:
  only BRAKE does. The held turn had pinned every car at 96 km/h with
  the slider half over. Scripted newcomers who never brake now meet
  track 1's walls about 9 times a lap (was 2.33).
- **The next car, when the coins cover it** since 6 December: the
  results' way to the garage names the next car up the ladder before
  any wheels or paint, and opens the garage on it with BUY live. The
  music plays gospel, east coast rap, west coast rap, then disco.
- **The goal on the screen in a run** since 5 December, night: the
  line under a run's total names the next star's points as it is driven
  ("380 for 1 star"), a star is heard as it is won, and the results' GO
  AGAIN says how far short of the next star the run fell. Measured and
  left: the park's first reward (20 s at the median); it goes quiet in
  its second minute, with nothing pointing at the arch.
- **Holding a slide, the park's cues and its way out** since 5
  December, after he played on his phone: BRAKE held with the slider
  now holds a slide (it had no throttle on the pedals and died in about
  a second), every place's sign says what to do there, the start's
  ground says how to slide, and an arch marked CAREER is the way out to
  the career.
- **The clean first minute is the default** since 4 December, by his
  word after playing on his phone on its side: no prompts or tips on
  touch, one small callout at a time out of the road, the stunt park
  always in the loaned drift build, and a save that has only driven the
  park lands back in it. `?clean=1` for before.
- **The new player round is the default** since 30 November, by his
  word after playing it ("definitely the way forward"): a first visit
  lands in the stunt park in the loaned drift build, the corner map is
  on, and touch drives on the slider, GO and BRAKE, which now reverses
  a stopped car.
- **The park twice the size and a faster loan are the default** since
  30 November, by his word after playing them (`review/park2/REPORT.md`,
  `?park=1` for the old ones): 425 by 290 m with a big loop of cones and
  a speed trap on a runway, 30 levels, and the loan about 1.3 times
  quicker in a straight line (0 to 100 in 1.5 s, 282 km/h). Newcomers
  do no worse than in the old loan.
- **The new player round is in behind three switches**
  (`briefs/NEW-PLAYER.md`, `review/newplay/REPORT.md`), after he shared
  the game around and had no positive feedback at all (nobody said
  why). `?start=park`: an empty save lands driving in the stunt park in
  the drift build fully upgraded, on loan, on round 2's handling (his
  pick at the review: as briefed, on its own handling, it did worse
  than the starter for scripted newcomers). `?map=1`: a see-through map
  top right. `?pads=2`: a steering slider and GO and BRAKE / DRIFT
  pedals on touch, which meet the buttons' bars exactly and no better.
  He played it on 30 November and made all three the default (above).
- Found on the way: **round 2's handling is on the starter only**, so
  every car a player buys still has the old held button and walls that
  stop it dead. Built for all four paid cars on 4 December
  (`briefs/ALL-CARS.md`) and merged behind `?cars=2`: far better for
  scripted newcomers, but the strong driver loses races he used to win
  (Sarrow, Dovane, Varsk), from the held turn and the kick. The fix,
  `briefs/HELD-TURN.md`, merged on 5 December and **the default the
  same day** by his word, with no more switches for new work: the
  strong driver wins again (313 of 314), a little slower on seven car
  and track pairs; newcomers still spin at the kind wall on Pro, Legend
  and in the park.
- **Round 1 is in and is the default** on driftfever.com since the
  evening of 22 November, by the author's word after playing the look
  on his phone: the look (`?look=1` for the old one) and Pro controls on
  a keyboard or gamepad (variant a until he picks; `?controls=easy` for
  the old ones). Since then: the paint fix, and the boot no longer
  flashes the race HUD before the title.
- **Round 2 is in and is the default** (`briefs/FIRST-MINUTE.md`,
  `review/first/REPORT.md`) since the afternoon of 23 November, by the
  author's word after playing it on his phone ("I love it");
  `?first=1` for the game before it. New evidence went into it: a
  friend of his played it and called the initial experience of the
  first race track "clunky", and his reading is that the first car
  needs to be more enjoyable to play with. Measured, the clunk was the
  starter on touch (held steer capped at 46 km/h, walls stopping it
  dead, camera cuts) and mid run builds; on keys, Pro a is rougher
  still for a newcomer and round 2 did not change it.
- **Pro is hidden and every run is Easy** since the evening of 23
  November, by his word after playing Easy on a desktop ("works well")
  and asking whether Pro adds much for a player: it is reached only by
  `?controls=pro`, and gamepads moved to Easy with the stick read all
  or nothing, like a key. Kept, not deleted, in case strangers on a
  desktop or CrazyGames ask for throttle control. Before that, the same
  evening:
- **Keyboards start on Easy again** since the evening of 23 November,
  with round 2's starter, after he played Pro on a desktop for the
  first time: "I turned, tapped drift, countersteered, and the car
  always overturned and crashed into the wall." On every Pro variant a
  caught slide spins once the countersteer key is let go with W held,
  because only lifting closes a slide (`game/test/controls/release.js`).
  On Easy his keys never spin, and the keyboard strangers earn a star 9
  times in 10 (was 0 or 1 on Pro a). Pro is one press away on the
  title's CONTROLS toggle; gamepads stay on Pro. W and Up no longer
  brake on Easy.
- He has played on a desktop once; the bench there still waits.
- He has emailed CrazyGames' developer support asking what fell short.

## Decisions waiting on the author


- **Fewer spins at walls in the paid cars** since 5 December, night: a
  wall no longer starts a slide for 0.4 s on the career's tracks; for
  scripted newcomers on Pro and Legend, spins fell from 8 to 2 and
  camera cuts from 11 to 4. The park's CAREER arch counts one way only,
  out, so nobody wanders through it by chance.
- **The career at the park's pace** since 5 December, evening: every
  career car is about a third faster in a straight line, the starter 0
  to 100 in 2.0 s (was 2.75) and 240 km/h (was 184), the fully upgraded
  drift build the park's car exactly. Newcomers on the slider touch a
  wall a third of a time more a lap than before.
- Pro's rework is dropped from the plan (his word, 23 November). If
  round 5's strangers on a desktop or CrazyGames ask for throttle
  control, its starting point is in `controls/release.js`: a slide that
  holds when the keys are let go, countersteer that closes it, lifting
  that ends it.
- Run `?bench=1&adapt=0` on his desktop and phone and send the result.
- CrazyGames' answer, when it comes, goes into the next brief.
- Later: first party counts (round 2), paid sounds (round 3), a backend
  (round 4).
- **Walls hard to see**, captured 7 December 2026, not started (his
  word: "not for now"). Justin, on his iPhone: "I reckon the walls are a
  bit hard to see lol dunno if that's the point, but they blend in
  pretty easy to the walls" (most likely the ground and the scenery
  behind them). It is the readability rule's own ground in
  `CLAUDE.md` (the road reads against the terrain), and it may be part
  of why turning feels like "always crashing into walls". When it is
  started: measure the barriers' contrast against the road and the
  backdrop on every preset and both tiers, on a phone's size, before
  changing anything.
