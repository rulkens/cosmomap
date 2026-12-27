# Nebula workbench

A local bench for a nebula volume: view it from any side, tune its look and its recipe's depths.

```
npm run nebula-workbench        # http://localhost:5950
npm run nebula-workbench:probe  # headless: fails on any WebGPU error
```

It draws with the `nebulae` Layer's own march and the app's post chain. Add `?gpuTimings` for pass
timings.

**Volumes.** `shipped` is the pyramid in `public/data`; `draft` is the coarse re-bake in the raw
cache (`npm run bake-nebula -- <id> --draft`). The bench shows levels 2 and 3 only: it never streams
level 0, so it is softer up close than the app.

**Views.** `Sun` looks as the telescope did. Drag rotates, right-drag pans, the wheel zooms.

**Recipe.** The left panel shows the depth points on the image. Click to add one to the picked
layer, drag to move, ⌫ to delete; ⌘Z undoes. "Bake draft" bakes the edited recipe into the raw
cache and shows it; "Save recipe" writes `recipe.json`, and only the full bake
(`npm run bake-nebula -- <id> --finest 0`) reaches the app.

**Compare with image.** The bake's starless image over the volume, left of a line you drag (or move
with the arrow keys). It shows only from the `Sun` view, before the camera is moved.

It has no build and no deploy: its dev server is also what reads and writes `data/nebulae/`.
