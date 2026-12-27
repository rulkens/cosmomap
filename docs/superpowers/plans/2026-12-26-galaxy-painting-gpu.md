# Galaxy painting on the GPU

**Goal:** the painted picture of a drawn galaxy (`paintedPictureOf`) is made on the GPU, so a new
galaxy no longer waits ~600–960 ms of worker time for it, and the look stays as it is.

**Why:** step 2 of making galaxies fast enough for hundreds in view. Step 1 was
`787581322a` + `424acc76c8`. Spec: `docs/superpowers/specs/2026-12-22-galaxy-model-architecture-design.md`.

## Measured before (12 kpc and up, worker ms, average of 5)

| Where | ms | Runs |
| --- | --- | --- |
| `paintedPicture`, 100 pc cells, up to 480² | 962 (625 of it `softNearest`) | once a galaxy |
| `draftMaps`, 200 pc cells, about half of it painting | 257 | once a galaxy, and on every move of a drag |

## Ground preparation

The painter still carries the mode that painted descriptions fitted to photos: no `drawn: true`,
`blob`, `pc`, the bar's lane, hollow, old and width. `describeArms` is the only producer left and
always writes the drawn mode. That mode goes first, in its own commit, with pixel-identical output;
the shader then ports half as much.

## Shape

```
request ─ describeArms ─ packPainting (CPU, small) ─ paintPicture (GPU) ─ readback ─┬─ draftMaps task (input given)
                                                                                    └─ quilt, drawnMaps (as today)
```

```ts
/** All the shader reads: the curves' points, the ring tables, the bar and the disc's end. */
export type PackedPainting = {
  readonly points: Float32Array<ArrayBuffer>; // see the table
  readonly arms: Float32Array<ArrayBuffer>; // per arm: first point, count, box
  readonly rings: Float32Array<ArrayBuffer>; // 64 rings × (young, old, dust, 12 lopsided)
  readonly uniforms: …; // side, radiusKpc, bar, end, kc
};
export function packPainting(description: PaintDescription, radiusKpc: number): PackedPainting;

/** The picture's eight channels a cell, `side`² cells, as the tasks read them. */
export const paintPicture: JobFn<DrawnArmsDef, [DrawnArmsRequest, number], Float32Array<ArrayBuffer>>;
```

| Point, 3 × vec4f | x | y | z | w |
| --- | --- | --- | --- | --- |
| 0 | x | y | ln width | taper |
| 1 | young | old | dust | inward shift |
| 2 | cos 2θ | sin 2θ | width for the distance | – |

Passes, one encoder, all entry points in `drawnArms/paintPicture.wesl`:

1. `arms`: per cell the three arm sums and the three geometry channels.
2. `ringRows` + `ringMeans`: a ring's mean as sums per row of cells, then over the rows. A ring with
   no cell takes the next one out that has. Runs for (1 + young, 1 + old), then for (dust).
3. `light`: profiles × arms × lopsided, over the ring means.
4. `finish`: bar, disc's end, colour, the encoding of `paintedPictureOf`.

Rules: exact loads, no filtering; nothing optional asked of the device; no submit over ~30 ms (split
by rows of cells if the 480² one is); buffers belong to the Map rig (`ensureMapRig`), built with it
and freed with it. A draft and a finished painting may be asked for at the same time: the passes and
the copy are recorded inside `readbackThroughStaging`'s queue, so neither overwrites the other.

## Tasks

- [x] **1. The painter paints drawn galaxies only.** Remove the photo mode from `PaintDescription`,
  `paintDescription.ts`, `armGeometry.ts`, `stubTaper.ts`, `describeArms.ts` and the netpaint
  `CONTRACT.md`. Output for every drawn request is byte-identical (checked by a script over ≥ 6
  requests at both sizes).
  **Files:** the above, `tests/layers/milkyWay/field/drawnArms/paint/*`, `tests/fixtures/drawnArmsReference.json`.
- [x] **2. The GPU painter.** `packPainting`, `drawnArmsRenderer`, `paintPicture`, the shader, beside
  the CPU one. Compared in a browser with the CPU's picture on ≥ 6 requests at both sizes.
  Where `describeArms` + `packPainting` runs is measured: on the main thread under 3 ms for the
  heaviest galaxy, else in a task.
  **Files:** `drawnArms/render/**`, `drawnArms/@types/**`, `drawnArms/paint/packPainting.ts`,
  `src/services/gpu/shaders/milkyWay/drawnArms/paintPicture.wesl`, `mapModel/@types/MapRig.d.ts`,
  `mapModel/utils/ensureMapRig.ts`. **review: yes**
- [x] **3. Switch and delete.** `generateDrawnPatches` and the draft use it; `draftMaps(request, input)`;
  the `paintedPicture` task, `paintedPictureOf`, `paintDescription`, `armGeometry`, `softNearest`,
  `ringMeanAt` go. `pinnedTasks.ts`: is `draftMaps` still better pinned? Measure, then say why or drop it.
  **Files:** `dustPatches/**`, `host/utils/createGalaxyFieldHost.ts`, `src/services/taskPool/*`. **review: yes**
- [x] **4. Guards.** What the CPU tests held (short arms at full strength, arms outlasting the disc,
  bar lanes on the leading side, the reference picture) moves to a browser probe,
  `tools/galaxy-dust/probePaintedPicture.ts`, in the manner of `probeDustNet.ts`. Vitest keeps:
  - `packPainting`: "a short drawn arm keeps full strength in its middle", "the points of an arm follow its knots"
  - shader parity of the shared constants
  - `createGalaxyMapModel.redraw.test.ts` on a plain made-up disc instead of the painter

## Definition of Done

- [ ] Channels within 1e-3 of the CPU's; the largest difference and where it is are reported.
- [ ] Final pictures of ≥ 4 invented galaxies, a barred one, M51 with an edited arm: same galaxy to
  the eye. The patch search picks the best of many near-equal patches, so single patches may differ;
  how many do is counted.
- [ ] Field unchanged, pixel for pixel. Measured documents opened as they are: unchanged.
- [ ] Before/after ms: first picture, finished, a drag's draft; GPU time of the painting at 480².
- [ ] Types, eslint, prettier, tests clean; no CPU painter left in `src`.

## Out of scope

The other CPU steps (amounts, light, drawn maps, layout), so one readback stays; map sizes by size on screen.
