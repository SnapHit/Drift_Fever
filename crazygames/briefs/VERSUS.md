# Brief: racing another person

Written 24 December 2026 by the reviewer, from the author's words the same morning. A background build session runs it on the local branch `race-live` in `/home/claude/wt-race`. The reviewer reviews, merges and deploys. The name in code is `versus` (files, tests, keys); "race" and "battle" are taken.

## What the author wants

- "human versus human racing", with "a kind of waiting room where player one who wanted a race would need to wait for a second player to be matched to".
- He agreed to all of the shape below, "with one exception: winning races on points alone because if a player crosses the finish line first but still loses on points it'll only confuse and annoy them".
- He then agreed to the answer to that: **the first across the line wins, always, and drifting earns the speed that gets you there first.**

The facts it is designed for: about 30 visits a day. Two strangers will almost never be waiting in the same minute. An empty waiting room reads as a dead game. A friend with a link always works.

## The rules of a race

1. **First across the line wins. Nothing else decides it.** No points on the screen during the race: the place (1st or 2nd), the gap in seconds, the laps, the boost. Points are still added up out of sight, by the scoring as it is, and only decide coins.
2. **Drifting earns boost.** A slide fills the boost; it fires by itself once the slide is over and the road ahead is straight enough, never in the middle of a corner. No new button. The fill and the firing must be plain to see and feel (meter, the speed lines and field of view that exist, a sound from what the game has).
3. **Equal cars.** Both drive the same tune (choose one the tracks suit, and say why). Each keeps their own model, paint, wheels, glow and smoke for looks.
4. **Cars pass through each other.** Nothing the other phone does ever moves your car or waits your car on the network.
5. **The same track for both**, from a fixed set (see "Drifting must pay"), 45 to 80 seconds for a newcomer. The room picks it; a rematch takes the next one. (Since 25 December 2026 the players choose it, by his word after he had raced: the host of a friend's race, the first to ask for a rematch, and between strangers whoever has been looking longer. The set is the same five.)
6. **Names are the generated ones** the leaderboards already give a player (`Solar Fox 61`, made in the Worker from the device's key). Never typed, never sent as text. The existing reactions work before, during and after the race. No chat.
7. **A player who quits loses; the other drives on to the line and wins.**
8. **Honest always.** A recorded run is called recorded, everywhere it appears. A computer driver is never passed off as a person. Never say how many people are online or waiting: the number would be nought.

## The three ways in, in this order

Build and commit each before the next. Each must stand on its own.

### 1. Race a friend

- One tap makes a private race and opens the phone's share sheet (or copies, where there is none) with a link: `https://driftfever.com/?vs=CODE`. The code cannot be guessed (at least 40 bits) and works for two players, for as long as the race lasts and at least 15 minutes of waiting.
- **The host leaves the browser to send the link.** On an iPhone the socket dies while they are in Messages. This is the ordinary path, not an edge case. The race must survive the host being away for minutes, they get their seat back on return, and a friend who arrives first is told "Solar Fox 61 is on the way back" and is not dropped.
- While waiting the host can drive the track alone (practice, with the boost). When the friend arrives, they are told, and brought to the start together. Never yank a player out of a run without a word: a short count, plainly worded.
- **The friend may never have seen the game.** The link goes straight to the race: no park, no first steps, no title. One card says who challenged them and how to drive (the game's own words for their controls), and one button. After the race, the results; from there the ordinary game, whose first minute must still work for them later as for any newcomer.
- A dead, full or finished link says so plainly and offers one next step.

### 2. Quick race

- One tap and you are racing within seconds, never looking at a waiting screen. Your opponent is a **recorded run of this same mode** (same rules, boost, tune and track), labelled as recorded, chosen near your own level.
- Runs of this mode are therefore kept: the path of a finished versus run, posted like a leaderboard run (`board/rules.js`, `board/ghost.js`, `worker/boards.js`), in the existing `Boards` class, bounded in number (say 60 a track, replaced so a spread of times stays), checked as those are (time, not score, is what must be possible here), obeying the player's POST MY SCORES switch and the author's ban.
- Until recordings exist on a track, the opponent is one of the game's own rivals driving it with the same boost and tune, by his own name, as in the rivals today.
- Meanwhile you are in the queue. If a real person turns up, both are **offered** the race: name, a button, a few seconds to answer. Mid run, the offer waits for the end of the run or shows as a quiet line with one tap; it never stops the car. Two people already in quick races at once must find each other.

### 3. A call to everyone online

- When someone starts a quick race or is waiting, everyone else in the game who could accept hears of it: "Solar Fox 61 wants a race" with RACE. On the title and menus, on the results, and in the stunt park as a quiet line. Never during a career, daily, rival or Lab run, a countdown, or a newcomer's first minutes (nobody before their first star). At most one at a time, gone after some seconds, not repeated for the same caller, and one tap turns the calls off for good (a switch where the sound switch is, if it fits, else where you judge best).
- One small connection per open page that could hear a call, hibernating, silent when nothing happens. State the cost.

## The shared race, which is the hard part

- **One clock.** Each phone measures its offset from the room's clock by several round trips when it joins and again before each start, keeping the best. The start is an instant on that clock, sent once both have said they are ready (track built, drawn, page visible). The countdown shows the time left to it. A phone that is late starts late, and does not get its own private GO.
- **The finish is an instant on that clock.** `main.js` drops time past `MAX_STEPS`, so a slow phone's physics runs behind the clock: the finish that counts is the shared clock when the car crosses, not the steps driven. Say how you handle a phone that stutters.
- **The room alone says who won**, once, and both phones show that and nothing else. A finish claims a time; the room checks it against when it arrived and the poses it saw (not in the future, not implausibly early or far back in the past), and waits a short, bounded time for the other's claim before it speaks. Two phones never disagree. Say what happens at an exact tie.
- **What is seen agrees with what is said.** The park draws others 100 ms and more in the past: 3.0, 6.2 and 10.1 m behind the truth at 20, 150 and 300 ms (`live/drawn.js`). In a race that would show you winning by a length and then tell you that you lost. Draw the opponent where they are now (carried forward along their motion and the road, corrected smoothly), and take the place and the gap from progress on the shared clock, never from the picture. Measure how often the picture and the result disagree, by delay, and by how close the finish was. A finish inside what can be seen is called a photo finish, with the margin.
- **Dropouts.** A short loss (a lift, a tunnel) is ridden out: the opponent's car carries on, then fades, a word is said, and the seat is kept for some seconds with a token only that phone holds. Longer, or a page left, and that player has lost; the other drives on and wins. A phone call hides the page: same rule. Both going leaves nothing behind. After the winner finishes, the other has a bounded time to get home.
- **Every deploy restarts every room.** A race in progress must survive it or end kindly, with nobody given a loss. Keep what the room needs in its storage, little, and delete it when the race is over (an alarm), so nothing accumulates.
- **Rematch**: both tap it. One waiting sees that they are, and that the other has gone if they have.

## Drifting must pay, or first across the line is a grip race

`VEHICLE.BOOST_*` in `game/src/tune.js` (car.boost, `physics/world.js`) exists and is off (`BOOST_MAX: 0`) because it pushed the scripted drifter into walls 1.5 to 2.4 times as often: it fires as a slide ends, which is often mid corner. The reviewer's first look (`game/test/versus/boost-first.mjs`, one run a cell, starter tune, seconds):

| Track | grip, off | mixed, off | grip, 1.5 s | mixed, 1.5 s |
|---|---|---|---|---|
| 1 | 37.8 | 40.1 | 38.8 | 38.2 |
| 5 | 56.8 | 55.6 | 56.9 | 54.7 (24 hits) |
| 9 | 59.8 | 62.5 | 60.3 | 61.6 |
| 13 | 65.1 | 60.1 | 66.0 | 58.0 |
| 17 | 67.8 | 71.3 | 66.6 | 69.9 |
| 21 | 66.3 | 69.1 | 67.8 | 66.5 |

So build the boost this mode needs (earned while sliding, kept, spent by itself on the straight) and tune it. **The bar, for every track in the set:**

- over at least 20 disturbed starts each, the better of `slide` and `mixed` beats `grip`, all with the boost on, by at least 1.5 s in the median, and in at least 80% of pairs;
- wall hits of the sliding drivers no more than with the boost off, on the median and the mean;
- a scripted newcomer on touch (the ones `test/stars` and `test/firstminute` use) finishes, and touches walls no more than with it off;
- driving straight at everything, or wiggling on a straight to fill the boost, does not beat driving well. Try to cheat it, and say how you tried.

A track that fails is left out. Three good tracks are enough to ship; aim for six. If you cannot get three, **stop and report**; do not bend the rule about who wins. Another way to reach the same bar is welcome if you can show it is better.

**The boost exists only in this mode.** Every other car, track, rival, ghost, leaderboard run and test is the same to the bit: `baseline/handling.js` and `park/same.js` pass unchanged, with no baseline touched.

## Screens

- The standard is 23 December 2026's (`CLAUDE.md`, "the results rebuilt round one next step" and "every menu's next step"): one solid next step a screen, the car in the clear, quiet lines, the breakdown behind DETAILS. Read both entries and `index.html`'s THE NEXT STEP ON EVERY MENU, and use the same pieces.
- **The way in is on the title**: a row of its own, right under the career, full width, saying in a few words that this is racing people. It appears with the leaderboard's tile (after the first star). It opens one screen with RACE A FRIEND and QUICK RACE. Upright first: he plays upright, and so do most.
- The race: place large, gap, laps, boost; the opponent's name over their car, and at the edge of the screen when they are out of sight; nothing over BRAKE, GO or the slider; the count never under a card.
- The results: YOU WIN or SOLAR FOX 61 WINS, both times, the margin, the coins; REMATCH solid (or NEXT OPPONENT after a recorded run); the rest small.
- Three languages (`en`, `es` neutral Latin American with tú, `zh`), every new string in all three.
- Coins: the career's rate on the hidden points, plus a modest win bonus you choose against `LOOP`'s prices, none for a walkover, so nobody farms it with two tabs. New save fields are added, never changed: `RESET.GEN` stays as it is and every save survives.

## The server

- Root files change by the author's decision, as for the live park and the leaderboards: `worker/`, `wrangler.jsonc`, `build-site.js` if needed, `publish-check.sh`, the root `CLAUDE.md`, `about/index.html`, `llms.txt`.
- **At most one new Durable Object class**, SQLite backed, tag `v4`; it is for ever, so name it plainly. One object for finding people (queue and calls), one per race, by name, is one class used two ways. `LiveRoom` stays as it is.
- Open only when `ROOMS_OPEN` allows it (the same dashboard variable: the author must not have to set another), and a constant in the file is its own off switch. Shut, unreachable, or not driftfever.com: the way in is not there and nothing is said. Never on the CrazyGames build. Never put `ROOMS_OPEN` in `wrangler.jsonc`.
- Bounded like the rest: races at once, sockets, message size and rate, storage; malformed input dropped; no address, header or anything else about a person read, stored or logged. Everything a client sends is untrusted.
- **Cost, measured**: requests, awake time and rows for one race, for one hour of an open page listening for calls, and what that makes a day on the free plan (100,000 requests, 13,000 GB-s, 100,000 rows written, shared with Raywake). If listening for calls costs more than a race, find a cheaper way.
- Counting new events needs the author's word. Do not add any; propose the list in your report.

## Hard rules

- **Never push, to any branch.** Never deploy. Commit locally as you go, small and complete: `git -c user.name="SnapHit" commit -q -m "..."`, no trailers, no model names, no session ids.
- Work only in `/home/claude/wt-race`. Never touch `/home/claude/drift_fever`, `/home/claude/wt-fit` or `/home/claude/wt-spanish`. Never delete anything outside your own worktree and `/tmp`.
- `CLAUDE.md` at the root and in `crazygames/` bind this. Read both in full first, then `briefs/PARK-LIVE.md`, `briefs/DRIFT-RACE.md`, `src/live/`, `src/board/`, `worker/`.
- No outside requests, no new libraries, fonts or audio files. Spend nothing. No secrets.
- Australian spelling, sentence case, no em or en dashes, plain words. No other game's name.
- Nothing about a network may touch the physics of the player's own car.
- Every claim measured, every probe with a known answer that can fail. If a thing cannot be tested here, say so.
- If the brief is wrong or two parts of it conflict, stop and say so in the report rather than working round it. Small choices are yours: make them, and write them down.

## Working here

- Two CPU cores, 7 GB, software drawing. One heavy thing at a time: never two browsers' probes together, never two `wrangler dev`. `export PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`; never `playwright install`. `node_modules` are links to the main checkout's: do not install into them.
- A test server can be left running by a probe that dies: stop only ones you started, by process id.
- `/home/claude/work/reg.sh` runs a list of probes but works in the main checkout: copy it and change its folder.
- Probes overwrite `crazygames/review/`: `git checkout -- crazygames/review; git clean -fdq crazygames/review` before a commit.
- Long sets: `nohup setsid`, a log, and look at it. Never end your work while a check you rely on is still running.
- Two real pages in one browser against a real `wrangler dev`, through a delay proxy (`test/live/proxy.js`), is how this is proven; scripted Node clients for the many cases.

## Tests to leave behind, in `game/test/versus/`

1. `boost.js`: the bar above, on every track of the set, and known answers.
2. `room.js`: the real Worker: codes, seats, the clock, start, finish claims honest and false, both quitting, reconnecting with the token and with a wrong one, a restart mid race, storage empty afterwards, limits.
3. `race.js`: two pages, 0, 80 and 200 ms each way with jitter: the same winner on both, always; the picture against the result; one page hidden, one closed, one stalled, one slow at drawing.
4. `friend.js`: the host away and back, a brand new device by the link, dead and full links, rematch.
5. `quick.js`: recordings kept, chosen and labelled, a rival when there are none, two people finding each other, offers and calls shown only where they may be, calls off.
6. `fit.js`: every new screen and the race's HUD at all 28 sizes of `iphone/sizes.js`, three languages, longest names.
7. The regressions: `baseline/handling`, `park/same`, `start/boot`, `start/firstlook`, `board/board`, `live/room`, `live/together`, `live/off`, `count/count`, `clean/return`, `journey/tenminutes`, `first15/page`, `play13/career`, `controls/pad`, `menus/check` and `menus/next` and `results/check` in three languages, `iphone/fit` for the race stages, the es and zh key and coverage checks, `loop/quota`.

## The report

`crazygames/review/versus/REPORT.md`, short: what is built, the choices made, the numbers above (boost table, disagreement table, cost), what failed and is not fixed, what cannot be known here (real phones, real networks, two real people), and the proposed counts. Update both `CLAUDE.md` files, `about/`, `llms.txt`, `publish-check.sh` and `ROADMAP.md` as rules and facts change. Finish by saying plainly whether it is fit to go live.
