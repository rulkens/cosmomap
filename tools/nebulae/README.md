# Nebula volumes

Turns a telescope image and a recipe into a 3D nebula: colour (emission) and dust (extinction) on one
grid. The view from the Sun is the image; the depth is measured where someone measured it and
modelled elsewhere, and the recipe says which is which.

## Files

| Path                                                 | Holds                                                                                                                                                                 |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data/nebulae/<id>/recipe.json`                      | the image, stars and haze to remove, depth points per layer with their source, the light, the dust ([`NebulaRecipe`](../../src/@types/data/nebula/NebulaRecipe.d.ts)) |
| `data/nebulae/<id>/look.json`                        | the app's exposure and its emission and extinction scales                                                                                                             |
| `data/seeds/structure_anchors.seed.json`, row `<id>` | where the nebula is: the only copy of its position and distance                                                                                                       |
| `data/raw/nebulae/<id>/`                             | the source image (not in git)                                                                                                                                         |
| `data/raw/nebulae/cache/<id>/`                       | the bake's output (not in git)                                                                                                                                        |

## Commands

```bash
npm run fetch-nebula-images                              # the source images
npm run bake-nebula -- pillars-of-creation               # levels 2 and 3, about 30 s
npm run bake-nebula -- pillars-of-creation --draft       # cache's draft/recipe.json → draft/, for the workbench
npm run bake-nebula -- pillars-of-creation --finest 0    # level 0 too: about 4 min, 34 GB, 40 GB free needed
npm run build-nebula -- pillars-of-creation              # sidecar and whole levels → public/data
npm run build-nebula-bricks -- pillars-of-creation       # level 0 bricks → public/data
```

The bake needs PyTorch, NumPy, SciPy, scikit-image and Pillow in the repo's `.venv` (or `NEBULA_PYTHON`), and is
quick only on a GPU (`mps`). The builders need `basisu` (docs/DATA.md, "Cosmic-web volumes"). After
a bake for the app, run both builders, in this order: the bricks are decoded with the sidecar's tops,
so `build-nebula` deletes the old ones. Delete `*_d1.npy` once the bricks are built; `--finest 0` makes them again.

The app draws the result in its `nebulae` Layer (switch "3D nebulae" in Labels & Guides).

## How the bake works

1. **Starless image.** Hand-listed and detected stars are filled in; the haze polygons are marked as
   not a surface.
2. **Coarse solve** on a grid of 4 image pixels, along the rays from the Sun: the warm surface becomes
   dust, placed in depth by the recipe's points and rounded off at the back; the cluster's light is
   marched through it; the lit skin and the gas around it get the colours that make the view from the
   Sun match the image.
3. **Level 0** (`--finest 0`) runs the same functions at one voxel per pixel in slabs, near to far,
   with finer noise added, then fits the colour twice more.
4. Rays become a box: the image plane scales with distance, by `D / (D - z)`.

`bake.json` ([`NebulaBake`](../@types/nebulae/NebulaBake.d.ts)) holds the grid, the coding tops and
`fitError`, the mean colour error of the view from the Sun against the starless image. For the
Pillars: 0.158 at level 0, 0.162 at level 2, 0.203 at level 3. Look at `front.png` (image left, bake
right), `views.png` (0°, ±35°, 80°, 180°) and `closeup.png` (level 2 left, level 0 right) after every
bake.

`--draft` is the coarse bake of `cache/<id>/draft/recipe.json`, written into `draft/` with
`sidecar.json`, `L2.bin` and `L3.bin` (rgba8, x fastest) beside it. It touches neither `public/data`
nor the full bake. The workbench's dev server runs it
([`nebulaPlugin`](../../packages/nebula-workbench/plugin/nebulaPlugin.ts)).

`bake.json` is written last, so without it the volumes are unfinished. An interrupted level 0 run
leaves a `slabs/` folder and goes on from it; the folder is safe to delete.

## Adding a nebula

1. A row in `structure_anchors.seed.json`, a `recipe.json` and a `look.json`. The fetch and the bake
   find the recipe by its folder.
2. A place in `src/data/places/`, its `PlaceId` and its row in `SCENE_ANCHORS`.
3. In the `nebulae` Layer: a source row and a band in `visibility.ts`.

No code in the bake is specific to one nebula.
