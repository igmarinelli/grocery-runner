# Grocery Runner

**I turned my weekend grocery run into a browser race.** The fastest route through Holy Foods is only half the problem. My wife is going to unpack that bag.

Start with one store, eight groceries and one moment of doubt at the bread counter. A rival takes the last short queue. You can spend ten points to text your wife or trust your memory. The clock stops at payment. The kitchen decides if that time counts.

## 1. Lock the store before dressing the shelves

Pick [Whole Foods Lincoln Park, 1550 N. Kingsbury Street, Chicago](https://www.wholefoodsmarket.com/stores/lincolnpark). At opening, [Chicago Magazine](https://www.chicagomag.com/dining-drinking/may-2009/whole-in-one/) described a 75,000 sq ft store, then the third largest, with a water tower in produce. A [pre-opening tour](https://gapersblock.com/drivethru/2009/05/15/whole_foods_whole_deal/) documents a scratch bakery, substantial produce department, staffed meat and seafood counters, cheese and wine. A [walkthrough](https://culinarycoach.wordpress.com/2009/05/27/anteprima-and-the-lincoln-park-whole-foods-grand-opening/) describes produce early, wine across from dairy and cheese leading into bread and prepared food. Those landmarks let a regular shopper make an informed turn.

**Evidence limits.** These accounts describe 2009. The [developer’s larger figure](https://crmproperties.com/properties/the-shops-at-kingsbury-square/) is a construction figure. Neither figure gives the playable footprint. No current measured aisle plan was located. The route study uses an invented 88 × 64 m rectangle with three cross-aisles. Its positions, prices, skylight design, four tills and sight lines are hypotheses. Holy Foods is fictional and independent.

1. Collect a permitted, dated public-area walkthrough from the exact entry used. Capture the department sequence, aisle headers from both ends, breaks, endcaps and lane approach. Avoid identifiable bystanders. Measure several spans or count known floor tiles. Record uncertainties instead of scaling from gross building area.
2. Draw walls, fixtures and walkable gaps in metres. Give each element a source, date and confidence. Trace entrance → apples → butcher → bakery → tills and two reverse routes. Have a local shopper flag wrong turns. Compare timed walks with a player at walking speed, aiming for segment lengths within 10% before fixing the map version.
3. Place departments, then numbered runs of shelves, bays, levels and product facings. Check reachability from the standing and crouched camera, basket clearance, sight lines and accessibility of every required item. Keep geometry, collision, routing and minimap on the same coordinates.
4. Keep everyday layout stable so knowledge pays. Randomize lists now. Add random store selection once a second branch passes the same check. Separate records by layout version.

## 2. Build in playable increments

Planning estimates assume one experienced game engineer with access to a 3D artist. They are effort ranges, exclude waiting for reference material and exclude a full commercial character production.

| Order | Work | Evidence to advance |
|---|---|---|
| 01 · 3–5 days | Verify store landmarks and model the walkable shell. Place eight stops and four lanes. | An automated runner reaches every pickup and every exit without crossing shelving. |
| 02 · 5–10 days | Build one finished bakery bay and adjacent aisle. Match the storyboard camera in Blender and Chrome. | Both breads are recognizable with tags hidden. Inspect flour, edges, shadows and readable prices at arm’s length. Measure frame times. |
| 03 · 8–15 days | Solo run with 30 buyable items, basket, clues, butcher, freezer, checkout, kitchen and retry. | A new player can finish without coaching, explain the wrong purchase and immediately try a different route. |
| 04 · 4–7 days | Seeded daily race, validated records, personal best, replay ghost and automated benchmark. | A replay reconstructs the receipt. An invalid or duplicate finish cannot enter the board. |
| 05 · 12–22 extra days | Live nonblocking rivals, four shared queues, room lifecycle, network prediction, reconnection and load tests. | Eight real clients can finish together. Test sixteen with an eight-runner visibility cap. Keep ghost racing if latency misses targets. |
| 06 · Ongoing | Expand products and character performances in small batches. Add slips, temptation, banter, surprise calls and rare bonuses. | Review each batch for repeat play, legibility, frame time, licensing and score drift. |

The first four stages total **20–37 engineering days**. Live rooms add roughly three to five workweeks. Fully shared shelf depletion, collisions and synchronized spill physics could add another 10–20 days and invite griefing. Leave those out of the first release. Test a live room early using plain capsules while artists work.

## 3. What the player actually does

Keep the deep green, warm off-white and DM Sans of [Aislewise](https://aislewise.igma.app/). Give the race its own slanted wordmark, lime accents and Barlow Condensed headings. Show the runner waiting with a basket. Play triggers a notification and his glance at the list. Start run begins the clock. Keep extra controls out of the opening hints. In the store, keep the center clear. Show elapsed time, count, a short list and a small lower-left rotating map centered on the runner. Limit it to the nearby aisles and nearby rival pins. Never show the entire route in play.

| Input | Result |
|---|---|
| WASD, mouse, Shift | Move, aim and sprint. Use pointer lock after Start. Escape releases it. Ranked time continues. |
| E | Highlight one reachable facing. Pick it up, look down and stow it. Retrieve any basket item, return it to its shelf or recover a spill. Show the current verb before pressing. |
| F | Open phone and review the list for free. Confirming a new question costs 10 points. Reading an answer again and incoming calls are free. |
| R | Toggle the targeted freezer door. Show a small cold-air cue until closed. |
| C or Left Ctrl, Space | Hold C or Ctrl where supported. Avoid Command and browser shortcuts. A small jump jostles groceries with a soft clink. Remap inputs and offer reduced motion. |

**Checklist and sound.** Tick the requested category on pickup and show a small provisional award. Keep the same credit through basket transfers. Reverse it on return or loss, then check the exact variant at home. The bakery trial uses 25 points. Balance multiple requests against the full route benchmark. Keep a quiet store murmur under foreground interactions. Give packaging, basket contact, footsteps, freezer glass, spills, phone and payment distinct cues. Lower the ambience during dialogue and provide a mute control. The current bakery uses synthesized sound. Audition licensed supermarket recordings for the full store.

**Visual review.** Reopen the saved Blender file and inspect the color view and both phone poses. Check the in-game screen at desktop and narrow widths, then review the item in hand, basket and both verdicts after animations settle.

**Guidance.** Find the nearest three unresolved requests by walking distance. Project one dim chevron for each toward the first reachable turn, strongest for the closest. Spread coincident directions slightly. Recompute at junctions, fade near the department, never reveal the exact shelf. Reduce to two, one and zero as items enter the basket. Use category matches so arrows cannot spoil a hidden variety. Removing an item restores its cue.

**Lists.** Begin with eight distinct families across at least five departments, two ambiguous choices at most. Generate one hidden specification per request at start. Any qualifying corn works. Apples can be Fuji, Golden Delicious or Granny Smith. For bread and meat, change the answer and supply a clue such as “tangy toast” or “the marbled one.” The phone always resolves uncertainty. Hide the verdict until home. In ranked mode no blind coin flips. A deliberately clue-free “only she knows” version belongs in casual play.

Between successive personal runs allow at most floor(0.7 × list size) shared families, so five out of eight. Rotate variants on repeats. Reject lists with unreachable stock or excess overlap. For rooms choose a common seed satisfying the group’s previous lists or rematch players. A fixed daily challenge is an explicit repeatable exception. Surprise tuna gets the same timestamp and hint for everyone, early enough to reroute. Exclude it from the first ranked version.

**Encounters.** Leon, the Black butcher, offers ribeye, tenderloin or top sirloin and hands over a wrapped order. Joy, the Black cashier, reads the room. Restockers warn sprinting players of wet floors. A seeded spill drops one or two nearby items onto reachable ground. Walking avoids it. No first-person camera roll by default. A shopper might say “Great choice of beans.” Give ambient speech a cooldown and captions. Never interrupt a clue. Hunger changes tone as the clock runs, with a round portrait and a single lower-screen caption.

**Voice audition.** Render each line once, compare timing against the scene and cache licensed audio. Keep dialogue text and timing usable when muted. No live model calls during a race.

- Leon, relaxed and quick — “How ya doing, young man? Ribeye, tenderloin, or top sirloin?”
- Joy, amused — “Hey honey, your wife must be hungry, huh?”
- Husband, out of breath — “Tell me about it.”
- Wife, holding the loaf up for a beat — “You took Italian bread. I asked for sourdough.”
- Alternate takes — “Baby, I forgot the tuna.” / “That’s not the tuna I asked for.” / “Oh baby, you didn’t have to.”

**Four lanes.** Self-checkout is visibly closed. Reserve a place only when entering a lane, show the full queue count and release the old place when switching. The automatic ID check adds time and Joy says “Honey, you’re so young.” A small devil arrow near wine and a “Baby, why are you taking so long?” text after pickup are optional jokes. Alcohol never appears on the list. Ask about a reusable bag before payment.

## 4. A receipt people can understand

The proposed rules below are tuning defaults. The storyboard exercises bread, texting, the freezer and the bag. The other rules are planned.

- Any missing item or wrong required variant means game over. Show the actual item beside the request and a retry. Rank valid runs by points, breaking ties by time. Keep a separate fastest valid time board.
- One alcoholic purchase plus up to one junk item can pass. Each costs 40 points. Allow one other ordinary impulse purchase at the same cost. Fail a second alcohol item, a second junk item, or more than two penalized extras total. Flowers and candles earn a line and zero points.
- Charge 10 per confirmed question, 15 per owned freezer door open at checkout and 1 for needing a bag. Returning products removes their purchase penalties. A rare aisle token gives 5 points, capped at two. Put these in casual mode or make them individually collectible at identical locations.
- Reserve “Fast runner” for a fast clean finish and “Right choice” for a correct unassisted tricky pick at home. No mid-run spoilers. End with a small dismissible link after Retry, “Tired of grocery running? Try [Aislewise](https://aislewise.igma.app/) for free.”

Use **round(1150 ÷ max(1, elapsed / reference)^1.25)** before the adjustments. Clamp at zero. Reference is the fastest modeled clean time for that seed and layout. A clean run within about 12% of reference clears 1,000. Server time begins at the shared start signal and stops at payment. Kitchen dialogue and loading do not count.

| Modeled policy | Walk | Assumptions | Finish | Points |
|---|---|---|---|---|
| Shortest path | 238 m | 3.8 m/s, 3 s per pickup | 1:47 | 1,150 |
| Everyday | 310 m | 2.4 m/s, 6 s per pickup | 3:17 | 533 |
| Backtracking | 600 m | 1.8 m/s, 10 s per pickup | 7:13 | 199 |

Each includes 20 seconds to check out. These are **simulations on the sketch**. The solver tries all remaining stop choices with cached results and exact corridor distances. Everyday and backtracking are scripted. No live game or human leaderboard exists yet.

Replace estimates by driving the same movement, aiming, pickup and checkout inputs as players. Run 100 seeds at least five times per policy. Compare the shortest walk, a nearest-first shopper and a shopper who misses an aisle and doubles back. Log turning, search, handling, calls and queues separately. First hold speed fixed to isolate routing. Then vary decision times. Reject impossible paths and rerun after map changes. Tune on a separate human cohort for a median around 500. Only label top 5% “Aisle ace” and top 30% “Quick cart” after at least 200 distinct comparable finishers. Use each player’s best valid run in that cohort. Show “Finding your feet” for the rest and provisional scores while samples are small.

## 5. One room, up to eight visible runners

**Build live racing as a layer on the solo game.** Start with eight connected players. Test sixteen in one race, keeping the local runner plus seven rivals in view. The complete room still competes for four lanes. A person waiting in line behind an unseen rival sees “3 ahead” even if only two avatars are drawn. A separate budget covers staff and shoppers. Prototype two detailed staff and six low-detail nearby shoppers, then profile checkout at its busiest.

- Send a short ID, server-generated nickname, outfit and avatar once on join. Place the nickname above human runners only. Cull it behind walls, fade it at range and avoid overlapping text. NPCs use uniforms and gestures. Ghosts use a translucent silhouette labeled Replay.
- A room server accepts sequenced inputs and owns movement bounds, the clock, pickups, questions, hazards, queues, ID checks and results. Clients predict local motion immediately. Each receives authoritative corrections and private inventory changes. Rivals receive poses, action, animation phase, generic prop and a four-level basket fullness indicator. They never receive another shopper’s exact list, purchases or answers.
- Rank rivals by checkout relevance, then proximity. Keep a two-metre preference for already visible rivals to reduce flicker. Add line-of-sight and camera priority when geometry lands. Drop off-screen meshes, lower animation rates at distance, and show distant rivals only in standings. Swap at most one visible model per update, favoring a doorway or occluded switch. Never let an invisible rival block a runner.
- Each player has independent stock, freezer state and spills. Share the start, layout, timed events and lane queues. Animate restockers locally from a common seed. Local shoppers do not change path times. Two players can buy the same last can.
- Send input at 20 Hz and start with 10 Hz snapshots. Interpolate distant players around 100–150 ms behind and ignore obsolete poses. Drop unsent stale snapshots under backpressure. Use server receipt order for simultaneous lane claims with a deterministic tie break. Treat finishing times within one measured timing tolerance as tied. Test 40, 100, 180 and 300 ms round trips plus jitter, packet loss and reconnects. Aim for under 120 ms room p95. Offer ghost racing when a stable local region is unavailable.
- The room prototype uses an 8-byte header plus 12 bytes per rival. At ten snapshots per second, **(8 + 7 × 12) × 10 = 920 bytes/s per viewer**. Eight and sixteen local WebSocket clients received 400 and 800 snapshots respectively over 50 ticks with the cap. Without it, sixteen needed 1,880 bytes/s per viewer. These numbers exclude inputs, private replies, headers, encryption and assets. This checks transport and selection only. Browser drawing cost, real ping and server capacity need independent tests.

### Idle and disconnected players

Use server timestamps. A meaningful move, aim change, shopping action or explicit “Still here” clears the inactivity timer. A heartbeat or just keeping the tab visible does not. A hidden tab reports visibility and stops sending held keys. Do not monitor unrelated screen activity.

1. Release an inactive checkout place at 30 seconds. Warn at 60 seconds with a visible and audible countdown. End the unfinished run at 90 seconds, mark it unranked, remove its avatar, close the socket and free the slot. Keep the paid result if the player already finished.
2. Expect heartbeats every five seconds. On a closed socket or ten seconds of silence, release the lane and allow 20 seconds to resume using an authenticated session. Keep the clock running. The original inactivity deadline still applies. Never reserve a queue position through a disconnect.
3. Sweep regularly during the race and set a server alarm for abandoned rooms. Make departure idempotent. Persist a final result once, retire empty rooms and remove transient state. Test browser suspension, duplicate tabs, stale reconnects and simultaneous payments. Timers are provisional. The included state machine tests transitions, while actual socket cleanup belongs to the live server.

## 6. The browser and the art pipeline

Use **TypeScript, Vite, Three.js and WebGL 2** for the game. The [Three.js renderer](https://threejs.org/docs/pages/WebGLRenderer.html) fits a custom first-person view and a lightweight HTML interface. Use a fixed-step controller and simple capsule and box collision. Try Rapier only when slopes or spills justify it. Evaluate Babylon.js if integrated editing and physics become more valuable than the small custom scene pipeline. Keep game rules independent of the renderer.

**Art standard.** Match the supplied character sheets and the concept frames. Use believable retail scale, rich material detail, readable type, warm overhead light, green enamel and oak. The early geometric camera studies only establish scale. The included Blender bakery is an offline material test. Its procedural materials require baking and its meshes need optimization for real time.

1. Build the camera match in Blender. Model bread scoring, woven rims and broad silhouettes. Bake base color, normals, roughness, ambient occlusion and lightmaps. Compare identical shots under neutral light and warm store light. Keep strong depth blur for cutscenes only. Verify small type, contact shadows, glass glare and bread recognition in motion.
2. Export glTF/GLB with reusable materials, mesh compression and KTX2 textures. Instance repeated products per bay. Use far shelf cards, middle-distance silhouettes and detailed selectable items nearby. Only activate physics for loose items. Stream departments beyond the first view and release unused textures.
3. Model husband A with swept hair, olive jacket and blue shirt. Preserve wife B’s round glasses, brown hair, cream knit and navy cardigan. Use the sheets for front, side and rear proportions. Check three-quarter likeness, then retopologize, unwrap, rig hands and faces, and test reach, running, a two-handed loaf lift, brow raise and guilty wince. Use simplified rival rigs, detailed first-person sleeves and a close-up kitchen rig. Get approval on expressions before producing dialogue variants.
4. Target 60 fps at 1080p on the development Mac, 30 fps on a modest integrated GPU. Measure p95 frame time, draw calls, GPU memory and loading with eight runners at checkout. Start with a 10 MB compressed first playable download and 250 draw calls in view. Adjust after measuring the bakery. Verify Chrome and Safari with a cold cache. These are goals, not measured performance.

## 7. Stock thousands of products without modeling thousands of objects

Use an offline catalog build. Store prices in integer cents with currency, unit, source, location, date and confidence. Keep the price snapshot fixed for a race. A dated local shelf tag outranks a regional observation. Fall back to a clearly marked fictional price if no trustworthy match exists.

- Start with 30 curated products, then 300, then 3,000. Use [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/) branded records for candidate names, sizes and identifiers. Keep barcodes as strings with leading zeroes. Loose produce and counter cuts need internal IDs. Review duplicate sizes and active assortment manually.
- Consider [Open Food Facts](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/) in a separate attributed data pipeline. Check image rights individually. [Open Prices](https://openfoodfacts.github.io/open-prices/guides/data/) provides observations with uneven coverage. No source here guarantees the stock, current prices or shelf positions of this branch.
- Use original fictional labels in the public build. Record provenance and redistribution terms before including branded Campbell’s-style cans, cereal artwork, photos or voices. Supplier-approved label fronts can replace templates later. Never put private reference sheets, vendor keys or unrestricted asset libraries in Git.
- Model reusable cans, tins, jars, bottles, cartons, bags and cereal boxes in several sizes. Wrap unique printed labels onto measured shapes. Show physical price strips and accurate variety names. Handcraft unwrapped food and premium close-ups. A visible stocked facing should be buyable.
- Index products by ID, barcode, normalized family, variant and aliases. Map each product to store version, department, aisle, bay, level and facing. Query by family to choose allowed IDs, then by bay when streaming geometry. Export a small manifest per aisle. A ray hit resolves instance → facing → product locally. The server verifies pickup range and accepted IDs. No third-party lookup during play.

## 8. Hosting and access

Stay on **Cloudflare**. A second web host adds little here. Use separate staging and production resources, schema migrations and a preview URL before a public launch.

| Component | Responsibility |
|---|---|
| Workers Static Assets and R2 | Serve the shell, scripts and small files. Use versioned, cached R2 objects for streamed scenes, audio and replays. [Static assets have a per-file size limit](https://developers.cloudflare.com/workers/platform/limits/). |
| Worker and [D1](https://developers.cloudflare.com/d1/) | Issue session and run IDs, reserve generated nicknames under a unique normalized index, retry collisions and store best valid results. Index boards by store, map version, rules, seed and mode. |
| [Durable Objects](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) | One SQLite-backed object per live room. Use WebSockets, server timers, atomic lane order and finalization. Store checkpoint state and recover safely. Hibernate when idle. [Location hints](https://developers.cloudflare.com/durable-objects/reference/data-location/) guide placement. Measure actual RTT. |
| Browser | Store public nickname, settings and local best per mode in localStorage. Use a server-issued secure session for identity. Clearing storage can lose a guest identity. Offer optional account linking later. |

**Trust boundary.** Validate reach, elapsed time, allowed actions, item ownership, server seed and event order. Accept each run ID once. Keep ranking inputs and score calculation server-side. Rate-limit joins and results, replay suspicious records and label offline runs unranked. Do not upload one database row per movement tick.

Start local with Wrangler. Deploy the first web build to a staging Worker, bind staging D1, R2 and room objects, then run two-region clients. Promote the same versioned manifest after smoke tests. Keep the prior manifest available for rollback. The [Workers paid plan](https://developers.cloudflare.com/workers/platform/pricing/) has a $5 monthly account minimum. Model [active room duration and requests](https://developers.cloudflare.com/durable-objects/platform/pricing/) and [R2 storage and operations](https://developers.cloudflare.com/r2/pricing/) from measured sessions. The minimum is not a monthly spending cap. If active-room costs or placement miss targets, move just the room server to regional Node processes with [Colyseus](https://docs.colyseus.io/) while keeping Cloudflare for the rest.

### Tools in order of value

1. **Now** — GitHub CLI, local Chrome and Playwright, [Blender background Python](https://docs.blender.org/manual/en/5.0/advanced/command_line/arguments.html), Three.js, glTF inspection and a representative lower-spec laptop. Repeatable Blender scripts cover the first asset work. A separate live Blender MCP is optional.
2. **Before production art** — obtain a dated store walkthrough, rights-cleared package references and an artist review for face and hand rigs. Use [ElevenLabs hosted MCP](https://elevenlabs.io/docs/agents-platform/operate/hosted-mcp) with speech permission after approving four lines. Review distribution rights before publishing audio.
3. **Before hosting** — request only staging resource permissions for Wrangler. Keep secrets out of the web bundle. Use browser traces before buying performance tooling.
4. **Only after profiling** — compare one local bake with an identical [Runpod](https://www.runpod.io/pricing) job including upload, startup, storage, output and cleanup. Agree on a spending limit and automatic termination before launching anything. GPUs help batch bakes and renders. They do not fix geometry, acting or browser performance. Optional fal.ai motion studies can wait for an approved shot.

**Next review:** play the two bread endings, check the map against a recent walk, then judge one interactive bakery bay with a real frame-time trace. Expand shelves only after those checks.
