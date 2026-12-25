# Grocery Runner

I turned my weekend grocery run into a browser race. There’s just one catch. My wife checks the bag.

![Holy Foods bakery material study made in Blender](frames/bakery.png)

**Playable solo prototype** · [Project memory](wiki/README.md) · [Game and engineering plan](docs/plan.md) · [Generated art and prompts](docs/art-prompts.md)

## Play the market

With Node 22 or later, run `npm ci` and `npm run market`. Open **dist/Market-run.html** directly in desktop Chrome. This self-contained build uses WebGL 2 and local storage. The market is a compact fictional layout inspired by Lincoln Park. The storyboard's route study is a separate, larger sketch.

Choose a nickname or shuffle a suggestion. Press Play to receive the list, then Start run to race. There are 36 displays with 164 varieties and 8–12 requests per run. Bread and steak are always on the list. Their varieties stay hidden until the kitchen verdict unless you ask. F opens the conversation for free. A text costs 25 points for steak, 20 for bread, 15 for apples and 5 for cheese. All cheeses tick the list immediately. Only the requested variety passes the kitchen check. A missing or incorrect request fails checkout. Extra purchases, drinks, messages, a paper bag, open doors and wet floors only cost points. Face Sunny up close to see the T prompt for directions. Pick one outstanding item per run for directions at a cost of 25 points. Her directions stay up for 13.6 seconds. Reopen T to read her reply for free.

Use the number row or keypad to select replies, tips, cuts and checkout options. Press 0 to leave a conversation on the phone. For long lists, Sunny’s last three shortcuts are K, L and N for items 10, 11 and 12. Each takes one keypress.

Move with WASD, hold Shift to sprint and aim with the mouse. R opens or closes cold cases. E takes the exact highlighted item. Look down slightly while holding a product. The round pointer moves inside the basket. Press E anywhere in it to pack automatically. Each request earns credit once. Steak earns 50, bread 30, apples, cheese and frozen goods 25, cans 10 and other requests 20. Flowers and candles surprise you with 25 each at home, once per category. Move the pointer across the basket and press E to retrieve an item. Push past the rim or press Arrow Up to look up, then aim at its display and press E to return it. The basket holds 16 items. Use the register marked open. Answer the bag question, then pay before the five-minute countdown expires. A gold stopwatch in an aisle buys another minute. Your time on the leaderboard still counts every second. The first sprint on a wet floor costs 10 points. The clock ticks faster at two minutes and the music changes in the final minute. Each list length has its own local best time for correct runs.

Both long sides of each grocery aisle and the end displays have individual stock. The scenery on high rear shelves behind counters is decorative. Staff and shoppers use animated expressions. Sunny moves between shelves. Joy staffs one randomly selected register per run. The game uses Web Audio, captions and browser speech when recorded lines are unavailable. M toggles mute. The first three runs play Green Lights, High Five and Cherry Soda. Cherry Soda repeats until the day after a win of at least 1,000 points. This browser remembers the order. The kitchen uses a short animated sequence. See the [project memory](wiki/README.md) for what still needs work.

To edit the staff models, run `blender -b --factory-startup --python-exit-code 1 --python art/staff.py -- dist/art`. Open **dist/art/Staff.blend**. The exporter updates **game/assets/Staff.glb**. The produce sign uses `blender -b --factory-startup --python-exit-code 1 --python art/orchard.py -- game/assets/Orchard.jpg large`. Add `gpu` for NVIDIA Cycles.

## Compare solo scores

Run `npm run dev` to build the hosted version, initialize local D1 and start Wrangler. Open its localhost URL. Use Leaderboard from the title or the rank link after winning to browse list lengths or compare the best result per player globally. On a saved win, **Share score** copies a challenge link with a dynamic preview image. If clipboard access is blocked, copy the selected link manually. Visitors get a fresh list of the same size and see the target score before playing. Apply api/schema.sql to existing D1 instances to add the challenge snapshot trigger. Guests can accept a generated name or choose their own. The board header includes a count of seeded scores. Local HTML never posts scores. The hosted version submits completed attempts under the guest nickname and shows the server time alongside the local result. Restarting a list puts it in local practice mode.

The server checks the issued list, counts each run once and calculates the time and score. This is a casual board. Basket contents and penalty events come from the client. A determined client could falsify them. See [the plan](docs/plan.md) for additional validation. There is no live multiplayer service. The original socket experiments are historical and excluded from the game build.

## Deploy to Cloudflare

[Play Grocery Runner](https://groceryrunner.igma.app/) on desktop. The production Worker serves the game and score API, with `grocery-runner-scores` bound as D1. The default `wrangler.jsonc` continues to use a local development ID.

For the maintainer, use `npm run deploy` from the authorized release machine. This runs the tests, builds a fresh `dist/production` directory and publishes using `wrangler.production.jsonc`. Production requires the 54 private character clips and notification sound in `game/voices`. They stay outside Git. A public checkout can still run the game with synthesized speech using `npm run site`. Keep automated production builds disconnected until a private asset source is configured.

For schema changes, inspect `api/schema.sql` and apply it with `npx wrangler d1 execute grocery-runner-scores -c wrangler.production.jsonc --remote --file api/schema.sql` before deploying dependent code. Verify the home page, the social thumbnail and `/api/board?size=global` over HTTPS. The 25 approved benchmarks live in starter_scores. They rank alongside saved wins without creating accounts, attempts or challenges. A matching player win takes priority over a benchmark in the same category.

For forks, create your own D1 database and use your own Worker name, domain, database binding and sharing origin. Supply your own audio or build with the synthesized fallback into a clean directory.

For a local two-browser integration check, initialize local D1 and run `node game/build.mjs --market --site --audit`. Serve that directory with `npx wrangler dev --local --assets dist/site-test --port 8798` and run `MARKET_URL=http://127.0.0.1:8798 node game/walk.mjs`. The audit includes camera controls for testing. Keep the audit build out of production.

## Play the bakery

With Node 22 or later, run `npm ci` and `npm run play`. Open **dist/Bakery-run.html** directly in desktop Chrome. Everything is bundled for offline use. The 3D bakery and basket render in real time. Checkout and home use illustrated stills. Only bread is interactive in this scene.

Press Play to hear the notification and read the request. Start run begins the clock. Walk with WASD and hold Shift to sprint. Aim with the mouse or arrow keys. If pointer capture is unavailable, drag to look. Press E to take a loaf. Look down and press E to put it in the basket. Reverse that sequence to return a loaf at the counter. F opens the phone. Confirm a text to spend 20 points. Walk towards lane 3 on the right, face the register and press E to pay. Needing a bag costs 1 point. Press M to mute or restore audio. Try another run for a different request.

The clock runs through menus and stops at payment. Only correct runs count toward the local best time. Taking bread checks the request and earns 25 provisional points. Putting it back removes that credit. The variety is judged at home. A successful run adds up to 1,125 time points based on a 10-second reference, then deducts penalties. This differs from the planned full-store benchmark.

Running `npm run playcheck` tests the browser game with installed Chrome. On a Mac, `node game/perf.mjs` after the build samples a turning walk at 1920 × 1080 using Metal. The development M4 Pro averaged 60 fps across 300 animation frames with a 16.8 ms p95 interval. This short local check excludes loading, multiplayer, networking and other hardware.

## Review a run

Use Node 22 or later. Run `npm ci`, then `npm run build`. Open **dist/index.html** directly in a browser. It works offline. Step through the seven scenes with the arrow keys. Leave the freezer open, ask about bread, change your loaf and check the verdict. The bakery scene switches between the concept and an offline Blender render.

**Store routes** traces the same eight requests with three shopping strategies. The map is a proposal inspired by Chicago’s Lincoln Park store. It needs a recent survey. Prices, distances, times and ratings are illustrative.

## Reproduce the checks

| Command | Scope |
|---|---|
| `npm run marketcheck` | Check individual target visibility, four shelf sides, two identical packs, retrieval and returns, 16 basket slots, all lanes and both verdicts in Chrome |
| `npm run walk` | Complete a generated run with a keyboard and mouse agent. It knows the answers and reads its pose in the separate audit build. |
| `node game/perf.mjs --market` | Sample frame times after building the release market on Mac |
| `npm test` | Controlled list generation, route and receipt tests |
| `npm run review` | Build and test both endings, map and narrow layouts in installed Chrome |
| `npm run bench` | Compute the shortest walk and compare scripted alternatives |
| `npm run frames` | Rebuild optional early Three.js staging frames in Chrome. These are geometry studies only. |

Set `REVIEW_DIR` to an existing folder to capture browser screenshots during market checks. The audit builds at **dist/test-market.html** and **dist/site-test** contain camera positioning and stock inspection helpers.

## Opening and sound

The bakery build loads the finished Runner.glb. No Blender installation or private files are needed to play. The editable model generator in art/runner.py requires the original 2720 × 1530 design sheet at private/references/husband.jpeg. Run `blender -b --factory-startup --python-exit-code 1 --python art/runner.py -- dist/art` to regenerate the GLB and an editable Runner.blend. Press Space in Blender to preview the four-second pose loop. The head, arm and basket have separate pivots. The game layers facial expressions onto the opening pose. A full walking rig remains future work.

Run `node art/brand.mjs` to rebuild the vector wordmark and favicon. Web Audio generates a stereo guitar-pop soundtrack, its final-minute variation, the store ambience, item handling and bonus sounds. The market build optionally bundles private voice clips 0–53 and message.mp3 from game/voices. Public builds fall back to browser speech and a synthesized notification. The footer uses the official [X logo](https://about.x.com/en/who-we-are/brand-toolkit). No voice service or sample downloads are needed.

## Recreate the bakery

With Blender 5.2 LTS on the path, run `blender -b --factory-startup --python-exit-code 1 --python art/bakery.py -- dist/art`. Open the generated Bakery.blend. The script uses system Georgia when available and falls back to Blender type. Use an empty target directory. To regenerate the two reusable bread meshes, placement data and texture maps, run `blender -b dist/art/Bakery.blend --python-exit-code 1 --python art/export_bakery.py`. The exporter rewrites the five assets in game/assets. The browser builds the surrounding shop separately.

## Credits and distribution

Original source code is under [MIT](LICENSE). The generated artwork listed in [the art notes](docs/art-prompts.md) and the storyboard sheets in frames/store.png and frames/home.png are visual references created using OpenAI image generation and supplied character designs. They are separate from the software license. The Blender study is generated from the included Python source. The offline viewer includes DM Sans. The playable build also includes Barlow Condensed. Both fonts ship with their SIL Open Font Licenses. No affiliation with any grocery chain. Source character sheets, service credentials and proprietary audio stay outside Git.
