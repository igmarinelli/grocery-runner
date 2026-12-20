# Grocery Runner · project memory

This is the single handoff for this game and the starting checklist for a second one. Keep one summary of decisions in this folder, technical detail in the [build plan](https://github.com/igmarinelli/grocery-runner/blob/main/docs/plan.md), and implementation history in [commits](https://github.com/igmarinelli/grocery-runner/commits/main). Later explicit decisions supersede early brainstorms.

## The game we chose

“I turned my weekend grocery run into a browser race.” Run a solo time trial through Holy Foods, Lincoln Park. Knowing where the shelves are should matter. The player gets a list from his wife, races the clock and discovers what he got wrong when she unpacks. The joke works best when the player was genuinely confident at checkout.

* Compete through persistent scores and personal bests. Live multiplayer, remote avatars, player limits, queues and inactivity eviction were dropped. Populate the store with believable shoppers and workers whose routes or dialogue vary. Keep people solid and aisles passable.
* Desktop browser first. On mobile offer “Open on Desktop” and a copy link before loading 3D assets. Use a confident, athletic title treatment, warm lighting, deep green, cream and lime. Keep the phone, timer and list legible over a busy store. Show loading progress where the runner will appear. Use the same identity for the favicon and share thumbnail.
* One stable layout first. Use real stores for department order, fixture dimensions, sight lines and navigation. The current Lincoln Park layout is an interpretation. A dated survey is still needed before claiming accuracy. Verify from above, from eye level and by walking routes in both directions. Only visible physical obstacles should block movement.
* Quality bar for people comes from the approved character sheets. Husband has swept brown hair, an olive jacket and blue shirt. Wife has round glasses, brown hair, cream knit and navy cardigan. Check the neck and collar, fingers, phone logo, speech, blinking and expressions in motion. Give staff the same care. Preserve reference privacy.

## Interaction contract

1. Choose a nickname or shuffle a playful suggestion. Play triggers the first chime and Wife’s list. Start run starts timing. Keep sound opt-in, with captions and mute. Use low store chatter, footsteps and material-specific handling sounds. Avoid overlapping lines.
2. Generate 8–12 groceries with at most 70% family overlap with the previous run. Rotate categories and variants. Always include bread and steak without naming the variety. Use everyday names like canned peas. Any corn qualifies. A milk percentage may be explicit.
3. Move with WASD, sprint with Shift, point with the mouse. Keep crouch and jump available without cluttering the start screen. Highlight only the exact 3D unit under the reticle, even inside cold cases. E picks up, packs, retrieves or returns. R operates glass doors. Preserve the identity and original position of each unit. A shelf-sized highlight is a bug.
4. Looking deliberately down opens a fixed-size basket with individually selectable, smaller groceries. No basket key. Release pointer lock and let the cursor leave over any rim. Give 25 provisional points at packing, undo on retrieval and defer judgment until home.
5. Offer subtle floor cues toward up to three nearby outstanding requests. Brightness hints at distance. Keep the map local. Increase clock pressure when progress stalls. Texting via F opens the conversation with Wife. Charge for the sent question only, 5 for apples and 10 for steak or bread. Close immediately and answer by notification.
6. Keep the butcher choice, one cashier assigned to a single random lane out of four for the entire run and closed self-checkout. Decide on a bag before Pay. Only Pay stops the 5:00 countdown. Menus and bag choice use time. One gold stopwatch spawns in a random aisle, with a 25% chance of a second. Each grants one minute. Zero ends the attempt without a score. Rank by real elapsed time and points. Include optional flowers, candles and refrigerated alcohol. Gifts net zero. Alcohol triggers ID. Apply deductions and reveal wrong products at home, then show scores, replay and a discreet [Aislewise](https://aislewise.igma.app/) link.
7. Compare valid runs by list length. Mark practice scores clearly. Keep invalid runs off the ranked board. Aim for roughly 500 points for an ordinary run and above 1,000 for mastery. Benchmark efficient, typical and slow routes and collect human results before claiming percentiles.

## Working rules for this and the next game

* Storyboard the decisive shots before spending on renders. Prove a single finished interaction from title to retry before scaling the catalogue. Review any proposed simplification with the owner before changing fidelity or interaction detail.
* Use Three.js for the browser, Blender for source models and GLB for delivery. Test the exported materials and lighting in the game. Use shared meshes and textures with distinct selectable units. Build collision, pathfinding and guidance from the same fixtures.
* Work in parallel on independent areas. Use local tools for iteration and time-limited remote compute for heavy, parallel jobs. Check cost and shutdown, then verify removal. Cache licensed dialogue ahead of play. Keep credentials, private photos and restricted audio outside the public repo.
* Test in an isolated muted browser away from the owner’s desktop. Never move their mouse or play audio on their machine. Capture and personally inspect the actual build at loading, start, interaction, checkout and verdict. Fix issues and recapture. Report untested states. Review anatomy, motion, color, lighting, textures, labels, clipping, HUD readability and playability.
* Commit each coherent working step, push it to GitHub and verify the remote hash. Keep this page current at decision changes. Separate working features from plans. Record remaining gaps and evidence for the next checkpoint. Preserve tested history.
* Keep standalone HTML local. Use a Cloudflare Worker and D1 for shared results. A temporary Quick Tunnel can expose a release preview against a test database. Keep debugging endpoints, administrative tools and private files out of the preview. The public code ships with fallback speech.

## What to reuse from the market build

* Reproduce a playable checkpoint with Node 22+, `npm ci`, `npm test` and `npm run market`. Open `dist/Market-run.html` for offline play. Use `npm run dev` for local Worker and D1 integration. See the [README](../README.md) for the other builds.
* A store with 36 displays and 162 varieties produced 7,393 physical units. Keep a stable ID for each one. The raycast, highlight, basket and return operation must all name the same ID. Check two identical products next to each other. Use physical fixtures for walking collisions.
* Measure visibility in screen space as well as world space. An arrow on walkable floor can still be hidden behind a prompt or basket. Review the normal starting camera, low shelves and a full basket. Test exiting through every rim edge. A mild look down must leave the shelf accessible.
* Track the highest number of completed requests. Stowing and removing the same item must not reset urgency. The current cues start after 13 and 25 seconds without progress. Stall warnings end when the list is complete. Deadline warnings still accelerate in the last 30 seconds. A sprint across a wet patch by a cold case costs 10 per crossing.
* Let desktop clients fetch the full-resolution textures concurrently with the script. Check actual network requests on both desktop and mobile. Time the race independently of frame rate. After payment, limit animation time per frame so a shader compilation delay cannot swallow the kitchen reveal.
* A clean source checkout and the developer build differ in recorded speech. Build both. Use a remote browser for input, screenshots and request counts. Software rendering validates interactions but cannot establish performance on a player’s GPU.

* Inspect the phone lowered and raised. Bend the individual fingers around the phone in its local coordinates and keep the palm behind the glass. Assign texture coordinates on every cuff even when they share one material. Keep skinned meshes bound to their own bones for turntable reviews.
* Use a distinct model or fitted package for every item. Check contact sheets and the actual shelf, including the nearest unit behind a sliding cooler door. Size each kitchen landing spot from the purchased mesh and test the projected flight paths for all 16 basket sizes.
* Rotate six opening lines with three gestures and vary the butcher’s welcome on each new conversation. Use a short caption by the speaker. Prioritize missing or incorrect bread, steak and other errors in the wife’s voiced reaction. Reserve clear screen space for score changes above the action.

## Open work to carry forward

Verify the real floor plan, tune scoring against measured runs, check performance on target hardware and audit public score validation before competitive launch. The server bounds claimed time bonuses to two but does not independently verify pickup paths. Wet-floor spills, surprise additions and a larger licensed product library remain open. Revisit those only after the core shopping loop feels good.
