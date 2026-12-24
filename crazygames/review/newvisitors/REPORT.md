# Why half of new visitors never start a race

Drift Fever, 25 December 2026. Agreed on 24 December, to follow racing another person.

## The short answer

Two groups are lost in two places, and the game had a hand in both. Desktop visitors go before their first drift. Chinese phone players drift, then go at the step that asks them to hold one for three seconds. Nearly everybody who gets past the opening steps does race: 17 did the last step, 18 began a race.

Four faults were found on the way. Their fixes went live on the morning of 25 December, by the author's word. Whether the race should wait for the steps at all is the author's call, below.

## Who is lost, and where

The anonymous counts, 22 December to 4 am on 25 December, for the first time split by device and language. The numbers are small, and some of the visitors may be robots or ours.

| First time | Desktop, English | Phone, English | Phone, Chinese | All |
|---|---|---|---|---|
| New | 18 | 7 | 17 | 42 |
| Held a drift, 1 s | 8 | 3 | 13 | 24 |
| Held one for 3 s | 7 | 3 | 7 | 17 |
| Began a race | 6 | 4 | 8 | 18 |
| Finished it | 2 | 2 | 4 | 8 |

## What was broken, and is fixed

1. **The keyboard's first step sent people backwards.** It said HOLD SPACE AND STEER TO DRIFT. Done from a standstill, that drives the car backwards in circles for as long as it is kept, and never does the step. It now says HOLD W, THEN SPACE AND STEER TO DRIFT, and done that way the step takes a second and a half. On a phone the old words always worked, as steering drives.
2. **NOW HOLD IT did not count the drift being held.** The count wanted a new drift, so a player who did as told and held on read 0.0 s for as long as he held. Now the drift that did the first step goes on being counted, and one drift does both. Four scripted newcomers who only wander about are offered the race after 15 to 45 s; it was 27 to 69.
3. **An empty page until the last file came.** The game is 120 files and the last of them drew the wordmark. It is in the page itself now, with a line moving under it.
4. **One lost file, and the page stayed empty for good.** Now it loads itself again, twice, and then says so with a button. A wait of 20 s is said too.

How long until there is something to see, by the line. Measured on the built site; about two seconds of each number before is this machine starting the game, which a phone does quicker or slower:

| Line | Before | Now |
|---|---|---|
| Home broadband | 3.0 s | 0.1 s |
| Good 4G | 3.8 s | 0.2 s |
| Busy 4G | 5.4 s | 0.4 s |
| China to the nearest Cloudflare | 6.3 s | 0.7 s |
| A poor line | 12.3 s | 1.2 s |

Nobody lost to 3 or 4 was ever counted: a visit is counted once the game has started.

**What this does not prove.** The first two faults are certain, and how many people they cost is not. Only 1 of 11 English players was lost at the hold; 6 of 13 Chinese ones were. The Chinese words asked for a new drift, so those players may simply have found three seconds hard, or not wanted to. The counts of the next week will show it.

**What to compare them with.** The counts from 22 December to 8:36 am on 25 December, the last before the fixes:

| First time | Desktop, English | Phone, English | Phone, Chinese | All |
|---|---|---|---|---|
| New | 19 | 9 | 17 | 45 |
| Held a drift, 1 s | 9 (47%) | 3 | 13 (76%) | 25 (56%) |
| Held one for 3 s | 8 | 3 | 7 (41%) | 18 (40%) |

The two to watch: desktop visitors who reach a first drift, and Chinese phone players who reach the three seconds. With only 19 and 17 people behind them, a rise has to be about 30 points to be told from chance, and still about 25 however many come after.

## What was looked for and not found

- **A trap in the first race.** Three scripted newcomers who only steer, and roughly, were home in 42 to 46 s with 183 to 207 points, where the first star asks 200. So why 10 of 18 left theirs is not known.
- **A page that never loads.** driftfever.com came up 24 times out of 24.

## The author's to decide

1. **Offer the race from the first second** (recommended). One tap or ENTER beside the steps, which stay for whoever wants them. Today the race waits behind two of them, and 25 of 42 never got through.
2. **Four more counts**, numbers only, by the same rules: the page opened (before the game's files), the first touch or key (which tells people from robots), a race left before its end and on which lap, and whether the game ran smoothly. Without them the desktop's loss, the wait and the unfinished races stay guesses. `/about/` and `llms.txt` would say so.

## Next, with no decision in it

**The game as one file instead of 120.** Measured: 0.50 MB to fetch instead of 0.79, the code there after 2.6 s instead of 4.1 on the China line and 5.9 instead of 9.9 on the poor one, and two files to lose instead of 120. It changes how the site is built, so it is a piece of work of its own.

## Checks

`test/start/wait.js` (the wait and the lost file, five screens, three languages), `test/park2/guide.js` 7 and 8 (the drift held on; the keyboard's step done as it says). Each has a known answer: the old behaviour, caught.
