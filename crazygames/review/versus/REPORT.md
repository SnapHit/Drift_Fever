# Racing another person: report

Built 24 December 2026 to `crazygames/briefs/VERSUS.md`, tested by an independent session that did not build it, repaired, tested by it again, and repaired again on 25 December. Code: `game/src/versus/`, `worker/races.js`, a handler in `worker/boards.js`. Probes: `game/test/versus/`. The rules for later changes are in both `CLAUDE.md` files.

## What is built

- **Race a friend**: one tap makes the race and opens the share sheet (or copies). The host may be away for up to 30 minutes and gets the seat back; the friend goes straight to one card with one button, is told the host is on the way back, and may practise. A race, the results, a rematch on whichever track the first to ask for it chose.
- **Quick race**: racing about 3 s after the tap, against a recorded run near the player's level, called recorded, or one of the game's rivals by his own name, called a computer rival. Meanwhile the player is in line; two people are offered each other and neither is stopped.
- **Calls** to everybody free, on the menus, the results and in the park. One switch, on the race's own menu.
- The title's row, the HUD, the results, English, Spanish and Chinese.

## Choices made

- **The first across the line wins and nothing else counts.** No points on the screen; they make coins, and the results say what the coins are for.
- **The tracks**: career 1 (3 laps), 3, 17, 19 and 23 (2 laps), easiest first, and the players choose from them (below). Track 9 went because its bends are wider than a slide goes, and 21 because clumsy hands lost seven seconds by sliding there.
- **The car**: the starter as a phone drives it in the career, with a slide that keeps its speed, bends tighter and answers a light touch: 16 degrees to 40, not the career's 30 to 46. Everybody drives the same one, whatever is in the garage. In the career's own car no boost tried made sliding pay.
- **The boost** fills by the degrees of road a slide carries round, after the first 20, so wiggling and donuts earn nothing. It fires by itself on the straight and stops before the bend. A hard hit leaves three quarters of it.
- **The finish**: each phone claims an instant on the room's clock; the room checks it against its arrival, the places seen, and when that phone last fell quiet, waits at most 1.5 s for a phone that is talking and 7 s for one that is not, and speaks once. An exact tie, to the millisecond, is a dead heat and both win. Under 150 ms is a photo finish, with the margin.
- **Dropouts**: 10 s gone is a loss; 20 s, and nobody's loss, when it was the room that restarted. The other has 25 s to get home after the winner.
- **One player, one window**, and one start is one run.
- **Coins**: the career's rate on the hidden points, plus 60 for beating a person (both, in a dead heat) and 30 for a recording or a computer rival. No bonus for a walkover, nothing for a race not finished.

## Choosing the track, 25 December

Asked for by the author after he had raced. One chooser (the track's shape from above, its name and its laps, a way each side) on the race's menu, and on the host's wait until the start is called; on the results a TRACK button changes the line under REMATCH or NEXT OPPONENT.

- **A friend's race**: the host chooses, before the link goes and after. The friend reads the track on the card before pressing Race, and is told when it changes. If they were ready, or out practising, they are taken to the new one and are ready again once their phone has built it.
- **A rematch**: whoever asks first has chosen; the other reads "wants one on The vice" and says yes to that or goes. Left alone it is the next of the set.
- **Quick race**: the same choice. Two strangers race on the track of whoever had been looking longer.
- The choice is kept on the device, begins on the first and easiest, and moves on to the next by itself as a race begins.
- Only the five that passed the bar below are offered, not the career's 24.
- `storm.js` now changes the track at random moments in most races, asks for rematches on random tracks and lets lines, pages and rooms fail in between: 9,500 pairs of phones, none on two different tracks, none decided wrongly, nobody left standing. Known answer: a room that does not write the choice down when the host's line goes shows the friend another track, and is caught.

## Drifting pays

A scripted driver who slides well against one who never does, 20 disturbed starts each, seconds, everybody with the boost (`boost.js`). "Off" is the slider with no boost.

| Track | Grip | Slide | Slide, off | Ahead | Pairs won | Walls, mean, on / off |
|---|---|---|---|---|---|---|
| 1 | 51.9 | 39.9 | 41.8 | 12.0 | 20 of 20 | 0.15 / 0.2 |
| 3 | 53.0 | 42.2 | 43.9 | 10.8 | 20 of 20 | 0.6 / 1.15 |
| 17 | 62.2 | 42.7 | 47.2 | 19.6 | 20 of 20 | 0 / 3.15 |
| 19 | 55.9 | 46.9 | 52.0 | 8.9 | 20 of 20 | 12.7 / 16.3 |
| 23 | 54.4 | 44.5 | 46.9 | 9.9 | 20 of 20 | 2.5 / 3.05 |

**For ordinary hands** (`people.js`: the same clumsy person racing himself, once only steering and once sliding too, by how good the hands are and how much of a person's bad habits they carry): ahead by 3.7, 3.4, 2.8, 2.9 and 1.6 s on the five tracks, winning 66 to 91% of the races. The clumsiest with every bad habit come out level (0.0 s, 51%, measured with track 21 still in the set). As first built the mode cost those people half a second to six a race; the independent test found that. Its own model of a person, written without sight of this one, agrees: +0.8 to +4.8 s.

- **A newcomer who only steers** meets 1% more walls with the boost than without (+0.25 a run on 27, 400 starts a case), as an odd slide earns a push. On track 3 it is 5% (+0.88 on 18).
- **A keyboard**, all or nothing, gains less: about level at middling habits, 3.5 s at its best, by the tester's model.
- Cheats: flat out, wiggling, sliding the wrong way and donuts were all slower than driving well, by 9 s at least.

## The career's other tracks, measured on 25 December

Against the same two bars (a scripted driver who slides well is at least 1.5 s ahead of one who never does, and meets no more walls with the boost; an ordinary person is at least 0.8 s ahead by sliding and wins 58% of the races). The searches were shorter than the set's own (60 tries for a slide, 150 for grip), so a near miss may yet pass. **Two pass both: Over and under and Thousand turns.** Neither is in the set: that is the author's word.

| Track | Slide ahead, good hands | Walls, on / off | Ordinary hands | |
|---|---|---|---|---|
| 13 Over and under, 2 laps | 12.1 s | 0.15 / 3.3 | +1.3 s, 68% | passes |
| 22 Thousand turns, one way | 2.6 s | 10.75 / 10.9 | +1.1 s, 66% | passes |
| 14 Switchbacks, one way | 5.9 s | 8.95 / 8.75 | +2.6 s, 74% | misses by a fifth of a wall |
| 11 Pin drop, 2 laps | 5.5 s | 13.5 / 13.05 | -1.7 s, 40% | |
| 15 Smoke ring, 2 laps | 4.7 s | 11.4 / 9.85 | -0.4 s, 54% | |
| 18 Serpent spine, one way | 4.5 s | not held to it | -1.0 s, 45% | |
| 24 The last bend, one way | 1.0 s | | | |
| 5, 7, 10, 12, 16 | behind, or level | | -6.6 s, 8% on 16 | |
| 20 Needle run, one way | not measured | | -5.7 s, 6% | |

Not measured: 2, 4, 6 and 8, one way and too short for a race. 9 and 21 were tried and dropped when the mode was built. A one way track is new to the mode: its words say laps, and the room's checks on a recorded run have only met circuits.

## What the tests found, and what became of it

The first independent test said do not go live: 22 faults, among them a winner put back on the grid, a stalled line that lost a race won, two windows fighting for one seat, waits with no way out and a boost that paid only experts. The second looked at pictures, and found that **a person's car was never drawn**: smoke, lights and a name, no car. Every probe had read where the car was and none whether it was on the screen; `seen.js` asks that now. It also found the winner's picture taken through a fence, a dead button after a rematch nobody could have, and a dozen words and sounds.

**`storm.js`** runs the real room and two of the game's own clients on a clock made by hand, so a race takes hundredths of a second and has its own bad luck: lines slow, stalled, cut or silent for ever, pages put away or loaded again, the room restarted, players who go. It found four faults the others had not: the room forgot how long a phone had been silent once it learnt that its socket had gone, and could speak too soon; a phone's own held up greeting could take its seat; a page loaded again was told it was open elsewhere; and a room woken by the news that one player had gone never told the other. On the room as it stands, 80,000 pairs of phones in 113,436 races, nine pairs in ten with bad luck of their own: none decided wrongly, nobody left standing, nothing left behind. 96 times the first car home lost, each time because the room had heard nothing from it for more than 6.5 s at the line, about where its patience ends (7 s).

## On the real site

`live.js` runs two scripted players, on the game's own client, against driftfever.com as it is deployed (25 December, build c84a7f2, 20 of 20; build 4611dbb before it, 15 of 15). The room came through every sleep: a host silent for 75 s and still in; the same host with its page put away and its line gone for another 75 s while the friend opened the link (488 ms to the card, the host named and shown as away, the track the one the host had changed to before all of it), then back in its seat and seen within 39 ms; a change of track with the friend there, heard within 61 ms; and a rematch after 75 s on the results, on the track of the one who asked first. In the first race the winner's line went dead for 3.5 s in the middle; its phone found that out and opened another, and both were told the friend by 0.180 s. In the second the winner's line was dead for 4 s as it crossed, and it still won, by 0.400 s on both. Run it after any deploy that touches the rooms.

## What is seen against what is said

How often the drawn car was the wrong one over the line first, by the delay each way and by how close it was (Node, every track of the set, half as much delay again at random):

| Delay | 10 ms | 20 | 40 | 60 | 80 | 120 | 200 | 300 |
|---|---|---|---|---|---|---|---|---|
| 0 | 27% | 4% | 0 | 0 | 0 | 0 | 0 | 0 |
| 80 | 36% | 20% | 3% | 3% | 2% | 0 | 0 | 0 |
| 200 | 49% | 44% | 32% | 23% | 19% | 11% | 0 | 3% |
| 80, drawn as the park draws | 50% | 50% | 50% | 50% | 50% | 50% | 50% | 16% |

A margin under 150 ms is called a photo finish for this reason. The drawn car was out by 0.13, 0.36 and 1.16 m in the median and 0.46, 1.52 and 4.58 m at the 95th.

Two real pages, 0, 80 and 200 ms each way: both named the same winner and the same times in all six races, the closest by 139 ms, and in each race the other's car stood where the result said.

## Cost

- **One race of a minute**: about 1,200 messages from the two phones, so about 60 requests at 20 to a request; about 75 s awake, 9.4 GB-s (worked out, not billed); about 14 rows written.
- **One hour of a page listening for calls**: about 5 requests, no run time while it sleeps, no rows.
- A day is held to 60,000 seconds of racing, about a thousand races of a minute, 60% of the free plan's daily run time, which the park, the boards and Raywake share. After that a player is told that races with friends open again tomorrow, and quick races go on against recordings. Raise `DAY_SECS` with Workers Paid.
- Every quick race or finished race posts one recorded run: 2 requests and a few rows, at most 12,000 kept a day with the leaderboards' own.

## Not fixed, and not from this work

- `results/check.js` in Spanish fails at 800x450 and 844x390 ("DOVANE RS un auto más rápido" is bigger than the next step), as at commit 133d464.
- `iphone/fit.js` needs `--noref` in this clone: the commit it compares with is not in it.

## What cannot be known here

- Two real people, a real phone, a real network, a real iPhone's Messages and back.
- The feel of the boost and of the mode's car, which nobody has driven by hand.
- Whether drifting pays for real players: it does for two models of ordinary ones.
- The run time Cloudflare actually bills.
- A changed copy of the game can still win: a phone may go quiet on purpose and claim to have been home. The room holds it to what a car could have done and no more.
- A native speaker's eye on the Spanish and the Chinese.

## Counts proposed, none added

Each waits on the author's word, as an anonymous daily number like the rest: links made; links opened; races between two people started, finished, and given up; rematches; quick races finished against a recording and against a computer; offers shown and taken; calls shown and taken; calls switched off.
