# Integration notes — build 03

- Assets from DevKit 01 and DevKit 02 are consolidated under `assets/`.
- `src/game.js` loads GLB assets with GLTFLoader and instantiates them in a third-person lane-runner loop.
- Input supports keyboard, touch buttons and swipe gestures.
- Current character is a static blockout. No skeleton, skin weights, facial rig or animation clips are present.
- The environment modules are instantiated as a visual set; this is an early scene layout, not a procedural infinite level system.
- Collision is lane + depth based and intentionally arcade-simple.
- Power-ups are temporary hit protection effects; spear/shield have distinct HUD labels but share one-hit protection in this prototype.
- No upload to GitHub.
