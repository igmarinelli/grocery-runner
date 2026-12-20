# Grocery Runner quality checks

After a change to the game, play through the affected interactions in the browser. Capture screenshots of the built game and inspect them visually. Check character proportions, clothing, skin, hair, hand contact with props, materials, lighting, shelf labels, HUD readability and clipping. Check playability while moving, taking and returning individual items, and interacting with staff. Fix issues and review fresh screenshots. State any remaining limitations and any checks that could not be run.

Explain proposed reductions in fidelity or interaction detail to the user before implementing them. Keep individual 3D items independently selectable through pickup, basket storage, retrieval and return.

Automated browser sessions must use game/silent-browser.mjs. Never route tests to the user’s speakers, including system speech.

Use an isolated remote browser for automated playtests. Keep audio muted, including synthesized speech. Do not take control of the developer's desktop or mouse. Keep test camera hooks out of public releases.

Commit and push coherent, tested steps to GitHub. Include the reason for each change and record verification and gaps. Keep [Project memory](wiki/README.md) as one Markdown summary in the repository’s wiki/ folder. Update it when project rules, decisions, or reusable lessons change. Keep keys, private references, licensed sound files, and temporary preview URLs out of published history.
