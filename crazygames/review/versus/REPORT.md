# Racing another person: report

Built 24 December 2026 on the local branch `race-live`, to `crazygames/briefs/VERSUS.md`. Nothing pushed or deployed. Code: `game/src/versus/`, `worker/races.js`, a handler in `worker/boards.js`. Probes: `game/test/versus/`. The rules for later changes are in both `CLAUDE.md` files.

## What is built

- **Race a friend**: one tap makes the race and opens the share sheet (or copies). The host may be away for up to 30 minutes and gets the seat back; the friend goes straight to one card with one button, is told the host is on the way back, and may practise. A race, the results, a rematch on the next track.
- **Quick race**: racing about 3 s after the tap, against a recorded run near the player's level, called recorded, or one of the game's rivals by his own name. Meanwhile the player is in line; two people are offered each other and neither is stopped.
- **Calls** to everybody free, on the menus, the results and in the park. One switch, on the race's own menu.
- The title's row, the HUD, the results, English, Spanish and Chinese.

## Choices made

- **The tracks**: career 1 (3 laps), 3, 9, 17 and 23 (2 laps). Five, not six: track 13 beat the bar for a good driver, but a newcomer on the slider met one more wall a run with the boost (+0.98, give or take 0.33, over 400 starts). 15, 19 and 21 were tried in its place and missed too.
- **The car**: the starter as a phone drives it in the career, with a slide that keeps its speed (33 m/s, was 24) and bends tighter, and a little less grip in a held turn. In the career's own car no boost tried made sliding pay (the slider 3.5 s behind on track 1).
- **The boost** fills by the degrees of road a slide carries round, after the first 20, so wiggling and donuts earn nothing. It fires by itself on the straight and stops before the bend.
- **The finish**: each phone claims an instant on the room's clock; the room checks it against its arrival and the places seen, waits at most 1.5 s for the other (4 s if it is out of touch) and speaks once. A false claim counts as when it arrived. An exact tie, to the millisecond, is a dead heat and both win. Under 150 ms is a photo finish, with the margin.
- **A phone that stutters** catches up as much as 0.3 s a frame; what it cannot drive it has lost, and the clock goes on.
- **Dropouts**: 10 s gone is a loss; 30 s, and nobody's loss, when it was the room that restarted. The other has 25 s to get home after the winner.
- **Coins**: the career's rate on the hidden points, plus 60 for beating a person (both, in a dead heat) and 30 for a recording or a rival. No bonus for a walkover, nothing for a race not finished.
- On a phone on its side, and on nothing else, the title's row stands beside the career, not under it: there is no height for one more row.
- When the daily is the title's main button, the row is under the daily.
- Two of the same car in the same paint: the other is drawn in another paint, or they could not be told apart.
- "Waiting" in a call means a quick race. A host waiting for a friend is not called out to strangers.

## Drifting pays

20 disturbed starts each, seconds, everybody with the boost. "Off" is the sliding driver with no boost.

| Track | Grip | Slide | Slide, off | Ahead | Pairs won | Walls, mean, on / off |
|---|---|---|---|---|---|---|
| 1 | 47.8 | 40.6 | 42.2 | 7.2 | 20 of 20 | 0.15 / 0.45 |
| 3 | 57.1 | 43.4 | 45.7 | 13.7 | 20 of 20 | 0.2 / 0.85 |
| 9 | 50.5 | 44.8 | 46.1 | 5.7 | 20 of 20 | 0.05 / 0.9 |
| 17 | 55.6 | 44.2 | 49.6 | 11.3 | 20 of 20 | 0.5 / 7.15 |
| 23 | 56.4 | 46.9 | 51.6 | 9.4 | 20 of 20 | 5.2 / 9.55 |

- Newcomers on the slider, 400 starts, steering alone and holding GO: home in 53.8 to 67.8 s in the median, every one finishes. The same stranger from the same start meets the same number of walls in the median, and in the mean between 0.41 fewer and 0.40 more on 6 to 41, each within what chance alone would give.
- **This reads the brief's "no more" as "no more than chance"**, which is looser than its words. At twenty starts the answer changed from run to run.
- Cheats: flat out, wiggling down the straights, sliding the wrong way and donuts were all slower than driving well, by 8.8 s at least, and the most any earned was 3.2 s of boost against 13.8.

## What is seen against what is said

How often the drawn car was the wrong one over the line first, by the delay each way and by how close it was (Node, every track of the set, half as much delay again at random):

| Delay | 10 ms | 20 | 40 | 60 | 80 | 120 | 200 | 300 |
|---|---|---|---|---|---|---|---|---|
| 0 | 25% | 5% | 0 | 0 | 0 | 0 | 0 | 0 |
| 80 | 33% | 18% | 4% | 3% | 3% | 1% | 0 | 0 |
| 200 | 48% | 46% | 33% | 24% | 19% | 12% | 0 | 0 |
| 80, drawn as the park draws | 50% | 50% | 50% | 50% | 50% | 50% | 50% | 19% |

The drawn car was out by 0.13, 0.39 and 1.17 m in the median and 0.47, 1.60 and 4.69 m at the 95th. The limits the probe holds it to (2 m and 5 m) were set after seeing these, to catch a later change for the worse.

Two real pages, 0, 80 and 200 ms each way: both named the same winner and the same times in all six races, and in each race the other's car stood where the result said. The closest of those was 344 ms, so a photo finish has been tried only in Node.

## Cost

- **One race of a minute**: 1,111 messages from the two phones, so about 58 requests at 20 to a request; about 75 s awake, 9.4 GB-s (worked out, not billed); up to 20 rows written.
- **One hour of a page listening for calls**: about 5 requests, no run time while it sleeps, no rows.
- A day on the free plan, with nothing else on it: about 1,400 races (run time is the first limit) or 21,000 hours of listening. It is shared with the park, the boards and Raywake.
- Every quick race or finished race posts one recorded run: 2 requests and a few rows, at most 12,000 kept a day with the leaderboards' own.

## Found and fixed on the way

- The room forgot that a waiting host was ready once it went to sleep (ten quiet seconds), and the race never started. Found at 200 ms; it is now saved, and `room.js` waits 14 s to check.
- A restart that closed both sockets first was read as two players leaving. It now counts for nobody.
- A player gone too long was left driving with no word. They now come to the results.

## Not fixed, and not from this work

- `results/check.js` in Spanish fails at 800x450 and 844x390 ("DOVANE RS un auto más rápido" is bigger than the next step). Commit 133d464 fails the same two.
- `iphone/fit.js` needs `--noref` in this clone: the commit it compares with is not in it.

## What cannot be known here

- Two real people, a real phone, a real network, a real iPhone's Messages and back.
- **Whether drifting pays for ordinary players.** It pays for a scripted driver who slides well. Scripted strangers who slide clumsily are several seconds slower than ones who never slide.
- The long waits at their full length: the host away for minutes (tried frozen, with the socket dead, for about ten seconds), and the 30 minutes and two minutes after which a race nobody comes to is cleared.
- The Durable Object's sleep as Cloudflare does it (the local one sleeps after about ten seconds, and that is what was tried).
- The feel of the boost and of the mode's car, which nobody has driven by hand.
- A deploy in the middle of a race on Cloudflare itself (tried by stopping and starting the local Worker), and the run time actually billed.
- That the CrazyGames package has none of it was read in the code and tried on another address, not in the package itself.

## Counts proposed, none added

Each waits on the author's word, as an anonymous daily number like the rest: links made; links opened; races between two people started, finished, and given up; rematches; quick races finished against a recording and against a rival; offers shown and taken; calls shown and taken; calls switched off.
