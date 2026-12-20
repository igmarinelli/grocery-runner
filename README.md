# Grocery Runner

I turned my weekend grocery run into a browser race. There’s just one catch. My wife checks the bag.

![Holy Foods bakery material study made in Blender](frames/bakery.png)

**Preproduction** · [Read the game and engineering plan](docs/plan.md). This repository contains an interactive storyboard, an editable Blender scene generator, route calculations and multiplayer experiments. The playable race and hosted scores are future work.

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

## Recreate the bakery

With Blender 5.2 LTS on the path, run `blender -b --factory-startup --python-exit-code 1 --python art/bakery.py -- dist/art`. Open the generated Bakery.blend. The script uses system Georgia when available and falls back to Blender type. Use an empty target directory. The offline Cycles materials still need baking and mesh optimization for play.

## Credits and distribution

Original source code is under [MIT](LICENSE). The generated storyboard sheets in frames/store.png and frames/home.png are visual references created using OpenAI image generation and supplied character designs. They are separate from the software license. The Blender study is generated from the included Python source. The offline viewer includes DM Sans with its SIL Open Font License. No affiliation with any grocery chain. Source character sheets, service credentials and proprietary audio stay outside Git.
