# Grocery Runner

I turned my weekend grocery run into a browser race. There’s just one catch. My wife checks the bag.

![Holy Foods bakery material study made in Blender](frames/bakery.png)

**Preproduction** · [Read the game and engineering plan](docs/plan.md). This repository contains an interactive storyboard, an editable Blender scene generator, route calculations and multiplayer experiments. The first solo bakery run is playable offline. A full supermarket, live rooms and hosted records are future work.

## Play the bakery

With Node 22 or later, run `npm ci` and `npm run play`. Open **dist/Bakery-run.html** directly in desktop Chrome. Everything is bundled for offline use. The 3D bakery and basket render in real time. Checkout and home use illustrated stills. Only bread is interactive in this scene.

Press Play to hear the notification and read the request. Start run begins the clock. Walk with WASD and hold Shift to sprint. Aim with the mouse or arrow keys. If pointer capture is unavailable, drag to look. Press E to take a loaf. Look down and press E to put it in the basket. Reverse that sequence to return a loaf at the counter. F opens the phone. Confirm a text to spend 10 points. Walk towards lane 3 on the right, face the register and press E to pay. Needing a bag costs 1 point. Press M to mute or restore audio. Try another run for a different request.

The clock runs through menus and stops at payment. Only correct runs count toward the local best time. Taking bread checks the request and earns 25 provisional points. Putting it back removes that credit. The variety is judged at home. A successful run adds up to 1,125 time points based on a 10-second reference, then deducts penalties. This differs from the planned full-store benchmark.

Running `npm run playcheck` tests the browser game with installed Chrome. On a Mac, `node game/perf.mjs` after the build samples a turning walk at 1920 × 1080 using Metal. The development M4 Pro averaged 60 fps across 300 animation frames with a 16.8 ms p95 interval. This short local check excludes loading, multiplayer, networking and other hardware.

## Review a run

Use Node 22 or later. Run `npm ci`, then `npm run build`. Open **dist/index.html** directly in a browser. It works offline. Step through the seven scenes with the arrow keys. Leave the freezer open, ask about bread, change your loaf and check the verdict. The bakery scene switches between the concept and an offline Blender render.

**Store routes** traces the same eight requests with three shopping strategies. The map is a proposal inspired by Chicago’s Lincoln Park store. It needs a recent survey. Prices, distances, times and ratings are illustrative.

## Reproduce the checks

| Command | Scope |
|---|---|
| `npm test` | Route, receipt, public pose, visibility and idle timeout tests |
| `npm run review` | Build and test both endings, map and narrow layouts in installed Chrome |
| `npm run bench` | Compute the shortest walk and compare scripted alternatives |
| `npm run room -- 16` | Five-second local WebSocket experiment with 16 simulated clients and up to seven rivals per stream |
| `npm run frames` | Rebuild optional early Three.js staging frames in Chrome. These are geometry studies only. |

## Opening and sound

The bakery build loads the finished Runner.glb. No Blender installation or private files are needed to play. The editable model generator in art/runner.py requires the original 2720 × 1530 design sheet at private/references/husband.jpeg. Run `blender -b --factory-startup --python-exit-code 1 --python art/runner.py -- dist/art` to regenerate the GLB and an editable Runner.blend. Press Space in Blender to preview the four-second pose loop. The head, arm and basket have separate pivots. A full walking rig and facial performance remain future work.

Run `node art/brand.mjs` to rebuild the vector wordmark and favicon. The game synthesizes the notification, store murmur, distant scanner, footsteps and item sounds locally with Web Audio. No voice service or sample downloads are needed.

## Recreate the bakery

With Blender 5.2 LTS on the path, run `blender -b --factory-startup --python-exit-code 1 --python art/bakery.py -- dist/art`. Open the generated Bakery.blend. The script uses system Georgia when available and falls back to Blender type. Use an empty target directory. To regenerate the two reusable bread meshes, placement data and texture maps, run `blender -b dist/art/Bakery.blend --python-exit-code 1 --python art/export_bakery.py`. The exporter rewrites the five assets in game/assets. The browser builds the surrounding shop separately.

## Credits and distribution

Original source code is under [MIT](LICENSE). The generated storyboard sheets in frames/store.png and frames/home.png are visual references created using OpenAI image generation and supplied character designs. They are separate from the software license. The Blender study is generated from the included Python source. The offline viewer includes DM Sans. The playable build also includes Barlow Condensed. Both fonts ship with their SIL Open Font Licenses. No affiliation with any grocery chain. Source character sheets, service credentials and proprietary audio stay outside Git.
