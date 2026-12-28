# A drawn galaxy's maps, made on the GPU

**Goal:** the steps between the painting and a drawn galaxy's maps (layout, dust amounts, light,
drawn maps) run on the GPU, with one readback at the end. The look stays.

**Why:** step 3 of making galaxies fast enough for hundreds in view. It builds on
[`2026-12-26-galaxy-painting-gpu.md`](2026-12-26-galaxy-painting-gpu.md), which must be merged first.

## Measured before (worker ms a galaxy, average of 5)

| Task | ms |
| --- | --- |
| `draftMaps`, without its painting | ~130 |
| `dustPatchesLayout` | 49 |
| `dustPatchesAmounts` | 123 |
| `dustPatchesLight` | 114 |
| `drawnMaps` | 66 |

Also two copies of the picture to the workers and one readback of the patches' canvas.

## Ground preparation

None needed: each step is already a function of (picture, patterns, side), and the draft is the same
chain at half the side over a flat pattern. Both stay so, as one job with a `coarse` argument.

## Shape

```
paintPicture ─► flow ─► quilt (as today) ─► amounts ─► light ─► bar, rings, complexes ─► codes ─► readback ─► regions (CPU)
   picture        ▲        skipped by the draft,                                          4 maps + young
   stays on GPU   blocks (CPU, small)  its pattern is 1
```

```ts
/** Drawn arms to a galaxy's maps. `coarse` 2 is the draft: half the side, no quilt. */
export const generateDrawnMaps: JobFn<
  DustPatchesDef, [DrawnArmsRequest, { coarse: 1 | 2 }], GeneratedMaps
>;
```

Building blocks, each once, shared by every step:

| Block | Today | On the GPU |
| --- | --- | --- |
| Blur | `clampedGaussianBlur`, sigmas 8.5, 1.5, 4, 3 (÷ `coarse`) | two passes, edge held, kernel in a buffer |
| Sum by ring, with a weight | loops in 6 places | the painting's `ringRows` + `ringMeans` |
| Curve through a table | `interpolate` | one WGSL function over a constant array |
| Quarter means of a ring (`amounts`) | sorts each of 10 rings | a histogram a ring; 1,024 bins over the ring's range |
| Median pitch (`flow`) | sorts all offsets, rounds to 0.1 rad | a histogram of 0.1 / 64 rad, rounded as today |

Stay on the CPU, because they are a few hundred items and need a seeded sequence: the blocks'
places, `armStretches` (its gains are drawn on the GPU), `knotRegions`,
`dustPatchesKnotsOnYoung`. The last two read young light, so they run after the readback.

Rules: as in the painting's plan (exact loads, no optional features, no submit over ~30 ms, buffers
on the Map rig, passes recorded inside the readback's queue). A drag may ask for a new draft before
the last one is back: the older one's result is dropped, as today.

## Tasks

- [x] **1. The flow on the GPU.** `dustPatchesTargetOf` + `flowBend` write the quilt's target buffer
  directly from the picture's buffer. `dustPatchesBlocksOf` runs without it.
  **Files:** `dustPatches/render/**`, `dustPatches/utils/{dustPatchesTargetOf,flowBend}.ts`, shader. **review: yes**
- [x] **2. Amounts and light on the GPU**, reading the quilt's canvas where it lies. The canvas
  readback goes. **Files:** `dustPatches/render/**`, `dustPatches/utils/{dustPatchesAmounts,dustPatchesStreak,clampedGaussianBlur}.ts`,
  `dustPatches/utils/light/*`, shaders. **review: yes**
- [x] **3. Bar, rings, complexes and codes on the GPU; the draft on the same chain.** The tasks
  `draftMaps`, `drawnMaps`, `dustPatchesLayout`, `dustPatchesAmounts`, `dustPatchesLight` and the CPU
  functions nobody uses any more go. **Files:** `dustPatches/{drawnMaps,tasks,render}/**`,
  `host/utils/createGalaxyFieldHost.ts`, `src/services/taskPool/*`. **review: yes**
- [x] **4. Guards.** `tools/galaxy-dust/patches/replay` compares the GPU's flow, dust and light with
  the Python reference it already holds. The risks the CPU tests named (bar without clumps, rings
  kept, arm light held) become checks of the browser probe from the painting's plan. Vitest keeps the
  blocks, the generator, the knots and shader parity.

After each task the galaxy in the workbench works and looks right; no step leaves two ways standing.

## Definition of Done

- [x] `replay` differences to the Python reference no larger than before, per channel.
- [x] Final codes against the CPU's: share of cells that differ, largest difference. Over 2 of 255
  anywhere but at a swapped patch is explained.
- [x] Pictures of ≥ 4 invented galaxies, a barred one, one with measured rings, M51 with an edited
  arm: same galaxy to the eye. Field and unedited measured documents: unchanged.
- [x] Before/after ms: first picture, finished, a drag's draft; GPU ms a step; bytes read back.
- [x] Types, eslint, prettier, tests clean.

## Out of scope

`fieldModel` (light map mips, twice a galaxy) and `dustNetInputs`: they read the maps on the CPU and
are also used by measured galaxies. Map sizes by size on screen.
