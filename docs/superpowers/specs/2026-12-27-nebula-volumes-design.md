# Nebula volumes: design spec

Turn a telescope image and published depth measurements into a 3D nebula you can fly into. The
Pillars of Creation come first, then Orion from the Roman first-light image, later Carina.

- **A bake** makes a voxel volume (colour and dust) from one image plus a recipe file.
- **A new Layer, `nebulae`,** marches that volume, streams its finest voxels around the camera and
  draws it over the stars, so its dust hides what is behind it.
- **A workbench** tunes the recipe and the look, and writes both as the files the bake and the app read.

## Rulings (owner, 2026-12-27)

| # | Ruling |
|---|---|
| R1 | The prototype bake's look is a good base |
| R2 | Depths nobody has measured are modelled, and the InfoCard says so |
| R3 | A new nebula march on the shared volume code; the palette march stays as it is |
| R4 | Pillars on today's one-level streaming, then nested levels |
| R5 | Orion (Roman) follows the Pillars |
| R6 | A nebula workbench |
| R7 | One texture holds colour and dust |
| R8 | `rotation` is required in every sidecar, the three shipped ones included |
| R9 | The prep refactors land first, as their own PR |
| R10 | The workbench is its own package, modelled on the galaxy bench, on shared UI components wherever possible |

Calls made in this spec, open to a veto:

- The composite draws after all stars (see "Compositing").
- One nebula draws at a time (see "Distance band").
- The colours are Webb's infrared colours, not an eye's view. The card says so.
- The app gets an on/off switch and no tuning section; tuning lives in the workbench.
- The reference site's volumes are never committed, shipped or used as bake input.

## Stages

| Stage | Holds | Spec |
|---|---|---|
| 0 | Prep refactors | this one |
| 1 | Pillars: bake, Layer, workbench | this one |
| 2 | Nested levels: several streamed boxes, voxels finer than 2.6 mpc | own ground check and spec |
| 3 | Orion, then Carina | a recipe each; Orion's image size, filters and licence are unconfirmed |

## Ground preparation

Signed off 2026-12-27. The prep PR changes no pixel and no per-frame cost.

| Prep | Bolt-on it removes | Blockers today |
|---|---|---|
| **P1** Volume formats per channel kind | A second, parallel RGBA loader, region and builder | `volumePyramidFormats.ts:7`, `pickVolumePyramidFormat.ts:4`, `basisuEncodeLevel.ts:14` |
| **P2** The box apart from the value coding, with a rotation | A nebula sidecar carrying a meaningless gain; a tilt applied outside the placement | `volumePyramidPlacement.ts:9,17,26`, `createDustVolumeSlot.ts:33` |
| **P3** `sampleVolume` returns the whole texel | A copied `sampleVolumeRgba` with the region logic in it | `volumeSample.wesl:31,58,61,68` |

Everything else is growth: a Layer folder, a source row, a place, a structure seed row, frame-order
lines, an over-blend sibling of the additive upsample, a bake tool, a workbench.

The greenfield cross-check asked for two textures and for separate look files. R7 settled the first;
the second is adopted. It also listed levels as an open-ended array. That is stage 2's question: brick
files already carry `L0` in their names, so adding levels renames nothing.

### P1: formats per channel kind

```ts
type VolumeChannels = 'r' | 'rgba';

const VOLUME_PYRAMID_FORMATS: Readonly<Record<VolumeChannels, readonly VolumePyramidFormatRow[]>>;
function pickVolumePyramidFormat(
  features: ReadonlySet<string>,
  channels: VolumeChannels,
): VolumePyramidFormatRow;
```

`r` keeps its three rows untouched. `rgba`, in preference order:

| Token | GPU format | Block | Bytes per texel | Level 0 bricks | Empty block |
|---|---|---|---|---|---|
| `astc6` | `astc-6x6-unorm` | 6 | 16/36 | yes | void extent, RGBA all 0 |
| `bc7` | `bc7-rgba-unorm` | 4 | 1 | yes | mode 6, all zero (`0x40`, then zeros) |
| `rgba8` | `rgba8unorm` | 1 | 4 | no | 4 zero bytes |

The `r` list's empty ASTC block decodes to alpha 1. Used for RGBA it would fill empty space with
solid dust, so each kind has its own.

Each row says whether it has level 0 bricks (`bricks: boolean`; true for all three `r` rows). The
brick builder and the detail region read that field, so no other code knows which format lacks them.

`loadVolumePyramid` and the detail-region host's deps gain `channels`. The encoder's RGBA path is not
prep: it lands with the Pillars bake, its first caller.

### P2: geometry, coding, rotation

```ts
type VolumePyramidGeometry = {
  gridDims: Vec3; unit: VolumeUnit; voxelSize: number; origin: Vec3;
  frame: ScalarFieldFrameKind;
  rotation: Vec4; // unit quaternion, box axes to `frame`; `origin` is in the box's own axes
  dataBox: { originVox: Vec3; dims: Vec3 };
};
type VolumePyramidSidecar = VolumePyramidGeometry & { levelMax; codeCurve; codeTop }; // as today
type NebulaVolumeSidecar = VolumePyramidGeometry & {
  emission: { curve: VolumeCodeCurve; top: number };   // linear radiance per pc, per channel
  extinction: { curve: VolumeCodeCurve; top: number }; // per pc
};
```

- `volumePyramidPlacement` and `volumePyramidLevels` take a `VolumePyramidGeometry`.
- The loader takes the geometry from its caller instead of fetching the sidecar a second time.
- The per-tier gain leaves the loader for a helper the cosmic web calls. The dust volume no longer
  has a gain to override.
- `fetchVolumePyramidSidecar` throws, naming the file, when `rotation` is missing. Without that, an old
  desktop data mirror or a cached manifest would feed `undefined` into the matrix and the volume would
  vanish without an error.
- The three shipped sidecars gain `"rotation":[0,0,0,1]`. Their voxel files do not change. The new
  sidecars reach R2 **before** the prep PR deploys; the running app ignores the extra field.

### P3: the whole texel

`VolumeSample.value` becomes `vec4<f32>`. The two marches read `.r`. The number of texture reads per
step does not change; `npm run perf` before and after confirms it.

## Where a nebula is

The structure seed gets a row `pillars-of-creation` (category `nebula`, RA 18h18m55.18s,
Dec −13°51′06.3″, 1690 pc), beside `eagle`. That row is the only place the position is written:

- `src/data/places/` derives a new `PlaceId` from it, which the Layer's distance band measures from.
- The bake reads the same row by id.
- It gives the nebula its name, card, palette entry and fly-to with the code that exists.

**Box axes** (right-handed): x is image right, y is image up, z points at the Sun. Image up is 2.6°
from north; the recipe holds that roll and its sign is pinned by a test. The bake turns position and roll into the
sidecar's `rotation` and `origin`, with the Sun at the origin.

**Precision.** At 1690 pc the existing single-precision ray setup puts the camera at most 0.1 voxel
off (2.5 mpc voxels, computed per axis; Orion at 400 pc is under 0.03). No change needed. Stage 2's
finer voxels must redo this sum.

## Data

### Files per nebula

```
data/nebulae/<id>/recipe.json   read by the bake, written by the workbench
data/nebulae/<id>/look.json     read by the app and the workbench, written by the workbench
```

```ts
type NebulaRecipe = {
  image: { file: string; url: string; credit: string; widthArcmin: number; rollDeg: number };
  stars: { x: number; y: number; r: number; spike?: number }[]; // removed by hand, image px
  haze: Polygon[];                                              // image areas that are not a surface
  layers: {
    name: string;
    basis: 'measured' | 'modelled';
    source: string;                       // the paper, or why this depth was chosen
    points: [x: number, y: number, zPc: number][]; // zPc towards the Sun, from the cluster plane
    outline?: Polygon;                    // claims these pixels for the layer
  }[];
  zRangePc: [far: number, near: number];
  light: { positionPc: Vec3 };            // the cluster, from the image centre
  dust: { peakPerPc: number; maxHalfThicknessPc: number; seed: number };
};
type NebulaLook = { exposure: number; emissionScale: number; extinctionScale: number };
```

Every constant that is specific to the Pillars moves out of the prototype scripts into the recipe:
the P1a polygon, the haze cut-outs, the bright-star list, the extinction peak, the thickness cap.

The image comes through `rawDataRegistry.ts` and a fetch script. The Webb credit line goes in
`src/data/creditGroups.ts`. It is "NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan
(STScI)", CC BY 4.0.

### Depths for the Pillars

| Part | Depth from the cluster plane | Basis |
|---|---|---|
| P1a | about 0 to 1 pc | measured: Karim et al. 2023 |
| P2, with the Shared Base | about 1 pc nearer than P1a | measured: Karim et al. 2023 |
| P3 | about 1 pc nearer than P2 | measured: Karim et al. 2023 |
| Which side each faces | | measured: McLeod et al. 2015 |
| Ridge, P4 | near side | modelled |
| Everything behind a visible face, small detail | | modelled |

### The bake

`tools/nebulae/`, Python in the repo's `.venv`, one command per nebula with the finest level as an
argument.

1. **Stars out:** the starless linear image.
2. **Shape:** dust mask from warm colour, layers by depth points, thickness inflated from each
   layer's outline, noise on the surface.
3. **Light:** march from the cluster to every voxel.
4. **Colour:** scale emission per ray until the view from the Sun matches the starless image.
5. **Levels:** write emission and extinction at 1×, 2×, 4× and 8× voxels.

Rules:

- **Solve coarse, refine fine.** Steps 2 to 4 run on the 4× grid, where the prototype takes 7 s.
  The full grid is 864 × 1440 × 1728 voxels with padding, 34 GB as four `f4` channels, so level 0 is
  produced in slabs along z, near to far, carrying each ray's optical depth between slabs. The bake
  checks free disk space first and deletes its level 0 files once the bricks are built.
- **Average before coding.** Levels are box means of level 0 in linear units, emission and extinction
  apart. Averaging coded values would darken the coarse levels.
- **Zero small values before averaging,** so levels agree on what is empty. Emission under code 2 goes to
  zero: 1.6% of the prototype's light.
- **Rays start at the Sun,** not parallel. It hardly matters for the Pillars (4′ wide) and does for
  Orion, so the bake has one path.
- **Output is four single-channel `.npy` sets** plus a JSON with their peaks and code tops. The
  builders' readers and per-voxel coding work on them unchanged; the four coded channels interleave
  just before compression. Nobody copies a peak by hand.

The grid is padded to the builders' crop rule (x and y in 96s, z in 8s). Native voxel: 2.56 mpc.

### Sizes (computed; the first real bake replaces them)

| | ASTC | BC7 | RGBA8 |
|---|---|---|---|
| Level 2, whole (216×360×432) | 15 MB | 34 MB | 134 MB |
| Level 3, whole | 1.9 MB | 4.2 MB | 17 MB |
| Region texture, 5 bricks per axis | 6 MB | 14 MB | none |
| Region texture, 8 bricks per axis | 25 MB | 57 MB | none |

**Level 0 is not mostly empty.** In the prototype 12% of the bricks hold dust, but the glowing gas
fills more: with the zeroing above, 56% of the bricks have content. That is about 0.5 GB of ASTC and
1.2 GB of BC7 before gzip. RGBA8 would add 4.8 GB, so **RGBA8 gets no level 0**: its format row
says so (P1), and those devices draw the base only. What one visitor downloads is bounded
by the region: 125 bricks of 49 kB (ASTC) or 111 kB (BC7) at 5 per axis, before gzip.

Level 1 is never loaded whole: it costs eight times level 2. The base is level 3 on the small tier and
level 2 above it, so `baseLevel` widens to include 3.

> **Risk: devices without compressed 3D textures.** They would fetch 134 MB at level 2. Check what
> Safari and the phone report before the Layer PR. If either falls back to RGBA8, those devices take
> level 3 at every tier, and the owner rules on whether that is good enough there.

## Runtime

### Layer shape

`src/layers/nebulae/`, modelled on `src/layers/interstellarDust/`:

- **Source row** per nebula: `{ type: 'nebulaVolume', id, binBaseName, look }`, plus the shared base
  fields. `look` is the imported `look.json`.
- **Slot** per nebula: the base pyramid plus its sidecar's coding. It loads near the band and gates
  the fade.
- **Region:** the core host and planner with `channels: 'rgba'`, reused as they are.
- **Target:** `nebula`, half resolution, `rgba16float`, retained, one for the Layer.
- **Planners:** the region, and an accumulation planner like the dust glow's.
- **Passes:** `nebula` (the march) and `nebula-upsample` (the composite).
- **UI:** one switch in the settings panel, on by default.

### The march

One step reads one RGBA texel, decodes it and applies both effects:

```
Δτ = extinction · extinctionScale · Δs
T' = T · exp(−Δτ)
L += T · emission · emissionScale · Δs · (1 − exp(−Δτ)) / Δτ      // Δs as Δτ → 0
out = (L · exposure, 1 − T)
```

- The closed form keeps brightness independent of step length.
- Codes are filtered, then decoded, as the dust march does.
- Extinction is grey: the image's colours already include the nebula's own reddening.
- Steps grow with distance, from about one voxel of the base level, never more than the tier's cap. The
  running mean's phase resolves the finer streamed voxels.
- The march stops when T drops under 0.01.
- `extinctionScale` changes how much dust hides. It does not change the baked shadows; the workbench
  labels it so.

### Accumulation

The retained target holds the running mean of `(L, 1 − T)` in linear light, with the volume code's
decay-and-add blend and blue-noise jitter. It restarts when the camera moves, the look changes or the
region's box or fade changes. The planner builds its own inputs key from those and calls the shared
`planVolumeAccumulation`; the shared key builder is tied to the palette march's settings.

### Compositing

`nebula-upsample` blends premultiplied-over into HDR, on the NEAR0 line, directly before
`structure-markers-near`:

```
… 'star-points', 'star-catalog', 'star-upsample', 'nebula-upsample', 'structure-markers-near', …
```

- The Milky Way, clouds and stars behind the nebula dim. Rings and labels stay on top.
- **Accepted flaw:** stars between the camera and the nebula dim too. From outside, the nebula covers
  little sky; inside, few catalogued stars lie within a parsec or two. A fix would give the nebula its
  own depth slices, as the dust has.
- Its pipeline is a sibling of the additive upsample with the existing `PREMULTIPLIED_OVER_BLEND` and
  the same shader.

### Distance band

A band `out: [150 pc, 250 pc]` from the nebula's place. At 150 pc the box is about 1.4° tall. The base
loads somewhat before the fade starts and is released past it.

One target and one running mean serve the Layer, so one nebula draws at a time. A test over the source
rows checks that no two places are close enough for their bands to overlap.

## Workbench

`packages/nebula-workbench/`, its own workspace package like `packages/mcpm-workbench`, modelled on
the galaxy bench (`tools/galaxy-renderer`): the same shell (viewport, head-up line, controls panel on
the right, compare panel on the left), its own store, an engine handle behind it. Local only. It draws
with the Layer's own renderer, so what you tune is what ships.

**Shared UI first.** Per ADR 0017, a component two apps use lives in `packages/shared`. So the
workbench PR opens with move-only commits, and the galaxy bench imports the moved files:

| Moves to `packages/shared` | Now in |
|---|---|
| `CollapsibleSection` (with `CopyButton`), `SliderGroup`, `AutoRotateToggle` | `src/components/` |
| `Hud`, `PassTimings`, `TonemapSelect` | `tools/galaxy-renderer/src/ui/` |

`Button`, `ToolButton`, `Slider`, `ParamSlider` and `CompactInfoTip` are there already. The galaxy
bench's `ControlsPanel`, `ComparePanel` and `Viewport` are tied to its store and engine: the panels'
frame is split out if that is a clean cut, and the contents stay its own. No component is copied.

A boundary test like `mcpmWorkbenchBoundary.test.ts` lists the few `src/` files the package may import:
the nebula Layer's renderer, its data types and the volume loader.

- **Look:** the three `look.json` values, live.
- **Recipe:** depth points over the starless image, dragged in x and y, z typed or dragged. Measured
  and modelled points look different. Light position and dust values beside them.
- **Bake:** a button runs the coarse bake through the dev server and reloads the volume.
- **Compare:** the view from the Sun against the starless image, as a wipe, with the mean error.
- **Save:** writes `recipe.json` and `look.json`.

The dev-server endpoint accepts only a nebula id that has a recipe folder, and binds to localhost.
Level 0 is baked from the command line only.

## Copy

The card says in plain words that the front is Webb's image, that the distances between pillars
are measured, and that the backs and the depth of the dust below are modelled. It also says that
the colours are infrared. Text goes through the `copy` skill.

## Performance

- **Budget:** march plus upsample at most 2.5 ms GPU at 1080p, medium tier, at the worst of three new
  perf poses: 5 pc out, between the pillars, inside a pillar's edge. Report ms and fps.
- **Outside the band:** zero passes, zero textures except the retained target.
- **Levers if over,** in order: fewer steps, then target scale 3. Skipping empty bricks buys little, since
  the gas fills half of them.
- **Existing volumes:** the dust and cosmic-web poses must not move.
- Neutral or negative evidence halts the landing.

## Testing

Only what can break unnoticed:

- `volumePyramidPlacement` with a real rotation puts the Pillars' box centre at the seed's position, with +z at the
  Sun and +y within 2.6° of north, on the correct side.
- `fetchVolumePyramidSidecar` refuses a sidecar without a rotation.
- The four-channel encode keeps channels apart and in order.
- The bake's sidecar and the seed row agree on position.
- Nebula bands never overlap.
- The bake reports the mean colour error of the view from the Sun at every level, against the starless
  image. Level 2 must stay within the prototype's 16%.

## Visual checks

1. From the Sun's direction, 5 pc out: the nebula against the Webb image.
2. From the side and from behind: solid pillars, no streaks along the line of sight.
3. A flight from 250 pc to between the pillars: the fade, the base load, bricks arriving.
4. The Gaia stars behind and beside the pillars.
5. Dust and cosmic web before and after the prep PR: identical.

## Non-goals

- Nested levels and voxels finer than 2.56 mpc (stage 2).
- Stars embedded in the nebula from the Webb image.
- Gas motion or any change over time.
- The nebula dimming stars by depth, or appearing in reflection and lensing captures.
- Lighting that reacts to the look settings.

## PR sequence

1. **Prep:** P1, P2, P3, one commit each. The owner's R2 sync of the three sidecars comes before the
   deploy.
2. **Pillars:** recipe, bake, builders' RGBA path, Layer, card. The owner's R2 sync of the volume comes before
   the deploy.
3. **Workbench:** the shared-component moves as their own commits first, then the package.

The Pillars PR needs the workbench only for tuning; its first recipe is the approved prototype's.
