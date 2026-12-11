# Brief: the stunt park, live

Written 11 December 2026 by the reviewer, from the author's answers the same day. A background build session runs it on a local branch. The reviewer merges.

## What the author wants

His words: "show it as a big playground with maybe up to ten other players also driving around and exploring and learning and just messing around", and "my core wish is to encourage real time and fun and surprising and funny and even hilarious interaction between people who just come along for some dumb simple fun".

His decisions on 11 December 2026:

- **Names:** typed, with a generated default for anyone who just wants to get stuck in.
- **Cars pass through each other.** Bumping is fun but deferred.
- **Keep it real.** An empty room shows empty, and people are shown joining and leaving. There are no fake players.
- **driftfever.com only.** CrazyGames is thought about later. Their package stays solo.
- **No open text chat.** Many players are teenagers. Interaction comes from preset things only: a horn, quick reactions and what the cars do.
- **Cloudflare:** the account is shared with another game (Raywake), and Workers Paid at US$5 a month is acceptable. The author switches the plan; this build never spends money.

## The shape, and why it is cheap

Every phone drives its own car exactly as now: its own physics, its own challenges, coins and guided steps. Nothing about your own car waits on the network.

- A phone in the park joins a room and sends its car's pose about 10 times a second.
- The room relays poses to the others and never simulates anything.
- Each phone draws the other cars interpolated about 100 ms in the past.
- Nothing is judged across phones and nothing is replayed, so cross-browser determinism does not matter here.
- The room is a dumb, rate-limited relay.

## Hard rules for this build

- **Never push anything. Not the branch, not main.** A push to any branch deploys driftfever.com (measured 6 December 2026). Commit locally as SnapHit, with no trailers. The reviewer merges and deploys.
- **The driving baseline does not move.** `game/test/baseline/handling.js` must pass unchanged.
- **With rooms off or unreachable, the park is the game as it is today.** That means `park/same.js`, `park2/guide.js`, `start/boot.js`, `journey/tenminutes.js` and `clean/firstminute.js` all pass.
- **This build touches the root, by the author's decision:** `wrangler.jsonc`, a Worker script, `build-site.js` if needed, `publish-check.sh`, and the root `CLAUDE.md`'s Deploy section. It is a recorded exception to "a crazygames session changes nothing outside `crazygames/`". Write the exception into both `CLAUDE.md` files.
- No outside requests except the game's own WebSocket to its own origin. No new fonts or libraries beyond what the Worker needs.
- Australian spelling, no em or en dashes, sentence case. Every claim measured; every probe has a known answer that can fail.

## Cloudflare: the rules learnt on Raywake

Raywake is the author's other game, on the same account; its multiplayer is already live.

1. **The Worker's `name` stays `drift-fever`,** or a deploy quietly goes to another Worker.
2. **Keep static assets off the Worker.** `run_worker_first` lists only the room paths (for example `/live/*`). Every other request stays a free static asset that never runs the Worker.
3. **One Durable Object class, SQLite-backed** (`new_sqlite_classes`), with migration tags only ever appended. **A deployed class cannot be removed by a revert.** So:
   - the off switch comes first: a one-line constant, plus a `ROOMS_OPEN` variable read from the environment, with `keep_vars: true` so a deploy never overwrites a dashboard variable;
   - with rooms off, the park is solo and says nothing.
4. **Set `workers_dev: false` and `preview_urls: false`.**
5. **Go live in two steps, as two separate commits.**
   - Commit 1 adds a plain Worker answering `/live/health` (`{ ok, open }`) and nothing else, which a revert can still remove. The reviewer pushes it alone and checks routing on driftfever.com.
   - Commit 2 adds the Durable Object and everything after it.
6. **A Worker that fails to build blocks every deploy of the whole site.** Pin wrangler's version in the repo, and run `npx wrangler deploy --dry-run` on every commit that touches the Worker.
7. **Every push restarts every room and disconnects everyone.** Pushes are frequent here, so reconnecting must be automatic and quiet.
8. **Limits that bound cost:**
   - a cap on live rooms and on connections per room (11: you and ten others);
   - incoming messages at most 64 bytes and 30 a second, or the socket closes;
   - malformed input dropped;
   - rooms exist only by name from the Worker, so a client cannot start rooms by inventing names.

   Use the WebSocket Hibernation API, so an idle room is not billed for its run time.

## What a player gets

1. **The park, live.**
   - Entering the park (first visit, the menu, or a return) joins a room with space. A full room opens another.
   - The HUD shows how many are here, for example "3 in the park", next to the park's list button.
   - "Kira joined" and "Kira left" appear as small callouts through the HUD's one place for what comes and goes, never over the road (the iPhone rule, `iphone/fit.js`).
2. **Other cars,** each drawn in its own car model, paint, wheels and glow, with:
   - its smoke, tail-light trails and tyre marks while it slides, driven from a slide flag and angle in its pose;
   - a name tag above it, kept readable and small, and faded beyond some distance;
   - a dot on the corner map.

   Cars pass through each other with a small, funny effect: a flash or puff and a "whoosh". Distant cars draw with lighter effects so a phone keeps its frame rate. Measure it.
3. **Names.**
   - The first time, a generated name is set (adjective, animal and number, such as "Amber Fox 27"), so nobody has to type.
   - A NAME row in the park's list lets a player type their own: 2 to 16 characters, letters, numbers and spaces.
   - A short blocked-word list (a file in the repo) turns a blocked name into a generated one on the sender's phone and again in the room.
   - The name is kept on the device, every access in try/catch.
4. **Mute.** Pressing a name tag, or a row in a small "in the park" list, mutes that player for the visit: their reactions and horn are hidden, and their name tag dims.
5. **Ways to be silly together, all preset:**
   - **Horn:** a HORN button on touch and H on a keyboard. Others nearby hear it, louder the closer, and see a ring pulse from the car.
   - **Quick reactions:** a small row of six, shown as a bubble over your car to everyone for about 2 s. Suggested: "Nice drift!", "Follow me!", "Race you!", "LOL", "GG", and a fire emoji. Keys 1 to 6 on a keyboard.
   - **Tandem:** when you slide within a few metres of another sliding car, both of you see TANDEM! and your drift points count more while it lasts. Use the race's existing close-drift idea (`scoring/tandem.js`, `TANDEM` in `tune.js`) locally, from the other car's interpolated pose. Nothing is checked across phones; it is for fun.
   - Rate-limit all three on the phone and in the room.
6. **Invite a friend.** An INVITE row copies a link (for example `?live=ROOMCODE`) that lands a friend in the same room if it has space. Room codes come from the Worker.
7. **Solo is always the fallback.** Rooms off, full, unreachable, or the device offline means the park plays exactly as today, with no error shown.

## Protocol, as small as it can be

- **Binary pose messages** of about 20 bytes:
  - position to a centimetre;
  - heading to 1/256 of a turn;
  - speed;
  - slide angle and flags (sliding, braking).
- About 10 a second while moving, fewer when still. Send only meaningful changes.
- Look (car, paint, wheels, glow, smoke colour) and name are sent once on joining and when they change.
- Horn and reactions are one byte each.
- The room relays poses to the others, perhaps batched into one message a tick.

## Testing in this sandbox

- **`wrangler dev`** running the real Worker and room locally, with scripted Node clients that drive the loan around the park using the existing park hands.
- **A delay proxy** adding round trip and jitter each way: links of 20, 150 and 300 ms, run one at a time.
- **New probes** under `game/test/live/`, each with a known answer:
  - other cars are drawn within a metre of their senders' true path at 150 ms;
  - joining and leaving callouts appear;
  - mute hides a player;
  - names: generated default, typed, blocked;
  - the horn and reactions reach others and are rate-limited;
  - the room refuses oversized or too-frequent messages and the 12th connection;
  - the off switch gives the solo park;
  - reconnecting after the room restarts;
  - the frame cost of ten other cars on the low tier against none.
- Hard timeouts on every command. Run probes one at a time with `PLAYWRIGHT_BROWSERS_PATH=/home/claude/pw`.

## Cost to report, measured

- Messages a second per player, averaged over a scripted session.
- Requests and Durable Object run time per player-hour against the free plan's 100,000 requests and 13,000 GB-s a day, and the paid plan's allowance.
- Cloudflare's Durable Objects pricing page, read 11 December 2026: incoming WebSocket messages bill 20 to a request, outgoing are free, and idle objects eligible for hibernation are not billed for run time.

## Done means

- Commits on the branch: commit 1 is the echo Worker alone.
- Every probe above passes, and the regressions listed in the hard rules pass.
- A Status entry in `crazygames/CLAUDE.md`, the root `CLAUDE.md`'s Deploy section updated, and `publish-check.sh` checking `/live/health`.
- A short report covering: what was built, the measured numbers, what could not be measured here (real phones, real networks, real people), and the exact steps for the reviewer's two-step deploy.

## Not in this build

- Bumping.
- Open chat.
- Any CrazyGames multiplayer.
- Any board or ghost sharing.
- Live races.
