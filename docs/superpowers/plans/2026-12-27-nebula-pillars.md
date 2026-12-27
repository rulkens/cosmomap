# Pillars of Creation: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development, under `docs/superpowers/conventions/sdd-execution.md`. Steps use checkbox (`- [x]`) syntax.

**Goal:** the Pillars of Creation as a 3D volume in the main app, baked from Webb's NIRCam image and a recipe file.

**Architecture:** a Python bake writes four single-channel `.npy` sets; the existing volume builders code, interleave and compress them; a new Layer `nebulae` loads the pyramid, streams level 0 around the camera, marches it into a retained half-resolution target and blends that over the stars.

**Spec:** `docs/superpowers/specs/2026-12-27-nebula-volumes-design.md`, stage 1 without the workbench. The spec stays in `specs/` until the workbench plan completes.

## Global constraints

- Branch `nebula-pillars`, stacked on `worktree-pillars-of-creation-volume`. The lower branch is merged upward; never rebase.
- Serial dispatches in this worktree. Commit with explicit `git add <paths>`. New files follow `.claude/rules/`.
- Nothing Pillars-specific in code: every such constant lives in `data/nebulae/pillars-of-creation/`.
- `denysbondartsov.com` volumes are never committed, shipped or used as input.
- Raw paths go through `tools/utils/io/rawDataRegistry.ts`; the Python bake takes its paths as arguments from the TS wrapper.

## Review focus

1. **Channels stay apart.** The gas has emission where extinction is 0. An encoder that weighs colour by alpha destroys it.
2. **The view from the Sun is the image**, not mirrored, upright, and rolled the right way.
3. **Pass order:** the composite after all stars, before the marker rings; no pass and no target texture work outside the band.
4. **The mean restarts** when the region's box, the look, or the volume changes.
5. **Zero reads when far:** the base must not load at the default pose.

---

### Task 1: Recipe, look, seed row, place and image

**Files:**
- Create: `data/nebulae/pillars-of-creation/{recipe,look}.json`, `src/@types/data/nebula/{NebulaRecipe,NebulaRecipeLayer,NebulaLook}.d.ts`, `src/data/places/pillarsOfCreation.ts`, `tools/fetch/fetchNebulaImages.ts`
- Modify: `data/seeds/structure_anchors.seed.json`, `src/@types/scene/PlaceId.d.ts`, `src/data/bodies/sceneAnchors.ts`, `tools/utils/io/rawDataRegistry.ts`, `package.json` (`fetch-nebula-images`), `ATTRIBUTIONS.md`, `src/data/creditGroups.ts`
- Tests: those that pin the seed's row count or the anchor list; `tests/data/places/pillarsOfCreation.test.ts`

**Contract:**

```ts
type NebulaRecipeLayer = {
  readonly name: string;
  readonly basis: 'measured' | 'modelled';
  /** The paper, or why this depth was chosen. */
  readonly source: string;
  /** Image px and pc towards the Sun from the cluster plane. */
  readonly points: readonly (readonly [x: number, y: number, zPc: number])[];
  /** Claims the pixels inside it for this layer. */
  readonly outline?: readonly (readonly [x: number, y: number])[];
};
type NebulaRecipe = {
  readonly image: { file; url; credit: string; sizePx: readonly [w: number, h: number]; widthArcmin: number; rollDeg: number };
  readonly stars: readonly { x: number; y: number; r: number; spike?: number }[];
  readonly haze: readonly (readonly (readonly [x: number, y: number])[])[];
  readonly layers: readonly NebulaRecipeLayer[];
  readonly zRangePc: readonly [far: number, near: number];
  readonly light: { readonly positionPc: Vec3 };
  readonly dust: { readonly peakPerPc: number; readonly maxHalfThicknessPc: number; readonly seed: number };
};
type NebulaLook = { readonly exposure: number; readonly emissionScale: number; readonly extinctionScale: number };
```

- `sizePx` is the working image, `[808, 1400]`: all recipe coordinates are in it, and level 0 has one voxel per pixel in x and y.
- The values come from the approved prototype, `.claude/desk/nebula-bake/{recipe_pillars,starless,bake}.py` in the worktree `pillars-of-creation-volume`: the layers, the P1a polygon as `outline`, the star list with its spikes, the three haze boxes as polygons, `peakPerPc` 26, `maxHalfThicknessPc` 0.30, light `[2.43, 2.72, 0]`, `zRangePc` `[-1.45, 2.95]`. `rollDeg` 2.6.
- Layers `P1a`, `P2`, `Shared Base` and `P3` are `measured` (Karim et al. 2023; signs McLeod et al. 2015); `Ridge` and `P4` are `modelled`. The prototype's `main` layer holds P2, base and ridge points; split it only if the bake gives the same image, else keep one layer with `basis: 'measured'` and a `source` that says which points are not.
- Look: `{ exposure: 1, emissionScale: 1, extinctionScale: 1 }`; Task 7 tuned the exposure to 2.
- Seed row `pillars-of-creation`, category `nebula`, RA 18h18m55.18s, Dec −13°51′06.3″, 1690 pc, radius about 2.2 pc, beside `eagle` and in its shape. The description says: the front is Webb's image; the distances between the pillars are measured; the backs, the ridge and the fourth pillar's depth are modelled; the colours are infrared. Plain words, two or three sentences, via the `copy` skill.
- `PlaceId` gains `'pillars-of-creation'`; the place reads its position from the seed row by id. Check that adding it to `SCENE_ANCHORS` changes no region's extent (the note on `GALACTIC_CENTRE_ANCHOR` there says why it could).
- Registry rows: `nebula.dir` (`data/raw/nebulae`, gitignored) with `<id>/image.jpg` from `https://cdn.esawebb.org/archives/images/large/weic2216b.jpg` (8423×14589, 31.8 MB), and `nebula.cache-dir` (`data/raw/nebulae/cache`).
- Credit: "NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)", CC BY 4.0.

- [x] Test `the place sits where the seed row says`: 1690 pc from the Sun, and `raDecDistToCartesian` of the row within 1e-12 Mpc.
- [x] Implement; `npm run build-structures` in this worktree, whose `public/data` is its own copy. Commit `feat(nebula): the Pillars' recipe, place and source image`.

### Task 2: The bake

**Files:**
- Create: `tools/nebulae/bake/{bake,starless,shape,light,colour,grid,viewCheck}.py`, `tools/nebulae/bakeNebula.ts`, `tools/@types/nebulae/NebulaBake.d.ts`, `tools/nebulae/README.md`
- Modify: `package.json` (`bake-nebula`), `docs/DATA.md`

**Contract:**

```
npm run bake-nebula -- <id> [--finest 0|2]      default 2
writes data/raw/nebulae/cache/<id>/{r,g,b,ext}_d{1,4,8}.npy   f4, C order, x slowest (d1 only with --finest 0)
       data/raw/nebulae/cache/<id>/bake.json
       data/raw/nebulae/cache/<id>/{starless,front,views}.png
```

```ts
type NebulaBake = {
  /** Level 0's grid, whatever was baked: [864, 1440, 1728] for the Pillars. */
  readonly gridDims: Vec3;
  readonly voxelPc: number;
  /** z of the grid's low corner, pc towards the Sun from the cluster plane. */
  readonly zLowPc: number;
  readonly emission: { readonly peaks: Vec3; readonly top: number };
  readonly extinction: { readonly peak: number; readonly top: number };
  readonly levels: readonly (0 | 2 | 3)[];
  /** Mean colour error of the view from the Sun against the starless image, per level. */
  readonly fitError: Readonly<Record<string, number>>;
};
```

Axes: x image right, y image **up**, z towards the Sun. The image is centred in the padded grid (x and y in 96s, z in 8s, at level 0).

**Method** (the prototype's look is approved; port it, do not redesign it):

1. Starless linear image and warm-chroma map from the recipe's stars and haze.
2. Solve on the 4× grid, in **ray coordinates** `(u, v, z)`: `u, v` are image pixels, so every ray from the Sun is a grid column. Shape, light and colour as in the prototype.
3. Refine for `--finest 0`: the same functions at 1× in z-slabs, near to far, carrying each ray's optical depth. 2D maps (outline, thickness, front detail, colour) at full image resolution; the solve's noise and light upsampled, plus finer noise octaves so the slope continues to one voxel; two colour-fit passes over the slabs, then the write pass.
4. Every z-slice goes from ray to box coordinates by one scale, `D / (D − z)` with `D` the seed row's distance.
5. Clip emission at the 99.99th percentile of its positive values and call that `top`, shared by r, g and b. Zero emission below code 2 on the cube-root curve (`top · (2/255)³`) and extinction likewise. Then block means for d4 and d8, in linear units.
6. Report `fitError` per level.

**Rules:** check free disk before `--finest 0` (needs 40 GB) and refuse with the number; write `.npy` files as memmaps; run on `mps`, `cpu` when absent; seeds from the recipe only; Python started with `-I` semantics for paths (no import from the raw folder).

- [x] Port and split the prototype; run `--finest 2`; `fitError` at level 2 ≤ 0.16. Look at `front.png` against the prototype's `front_vs_webb.png` and at `views.png` (0°, ±35°, 80°, 180°): solid pillars, no streaks along the line of sight.
- [ ] Run `--finest 0`; `fitError` at levels 2 and 3 from its means ≤ 0.16. **Missed:** 0.162 at level 2, 0.203 at level 3 (the small tier's only level). Built with it; accepting level 3 is the owner's call.
- [x] No unit tests: the fit error and the two images are the check. Commit `feat(nebula): bake a nebula volume from an image and a recipe`.

### Task 3: Four channels through the builders

**review: yes**

**Files:**
- Create: `src/@types/data/volume/{NebulaVolumeSidecar,VolumeChannelCoding}.d.ts`, `tools/@types/volumes/VolumeChannelSource.d.ts`, `tools/volumes/utils/interleaveChannels.ts`, `tools/nebulae/utils/{nebulaRotation,nebulaFieldRow}.ts`, `tools/volumes/data/rgbaPng.ts`
- Modify: `tools/volumes/{buildVolumePyramid,buildVolumeBricks}.ts`, `tools/volumes/utils/{basisuEncodeLevel,brickEntryBytes,volumePyramidFieldRow}.ts`, `tools/volumes/data/{basisuArgs,volumePyramidFields}.ts`, `tools/@types/volumes/VolumePyramidFieldRow.d.ts`, `src/utils/volume/{volumePyramidPlacement,volumePyramidLevels}.ts` and `src/@types/data/volume/VolumePyramidRequest.d.ts` (`baseLevel: 1 | 2 | 3`), `tools/deploy/r2/dataFamilies.ts:36-52` (formats `bc7`, `rgba8`), `package.json` (`build-nebula`, `build-nebula-bricks`)
- Tests: `tests/tools/volumes/utils/{interleaveChannels,basisuEncodeLevel}.test.ts`, `tests/tools/nebulae/nebulaRotation.test.ts`, `tests/utils/volume/{volumePyramidPlacement,volumePyramidLevels}.test.ts`, the R2 family test

**Contract:**

```ts
type VolumeChannelCoding = { readonly curve: VolumeCodeCurve; readonly top: number };
type NebulaVolumeSidecar = VolumePyramidGeometry & {
  /** Linear radiance per pc, one top for r, g and b so a code triple keeps its hue. */
  readonly emission: VolumeChannelCoding;
  /** Per pc, in alpha. */
  readonly extinction: VolumeChannelCoding;
};
type VolumeChannelSource = { npy: { dir; stem }; nativePeak: number; codeTop: { value; quantile }; codeCurve; zeroBelowRaw };
type VolumePyramidFieldRow = VolumePyramidGeometry & { id: string } & (
  | { readonly channels: 'r'; readonly sources: readonly [VolumeChannelSource] }
  | { readonly channels: 'rgba'; readonly sources: readonly [VolumeChannelSource, VolumeChannelSource, VolumeChannelSource, VolumeChannelSource] }
) & { readonly wholeLevels: readonly (1 | 2 | 3)[] };   // [1,2,3], or [2,3] for a nebula

function interleaveChannels(channels: readonly Uint8Array[]): Uint8Array; // 1 → the same array, 4 → rgba
/** Unit quaternion, box axes to equatorial. z → the Sun; y → north turned by rollDeg. */
function nebulaRotation(raDeg: number, decDeg: number, rollDeg: number): Vec4;
```

- Sidecar `origin` is `[-gx·v/2, -gy·v/2, -distancePc + zLowPc]` in box axes, `unit: 'pc'`, `frame: 'equatorial-cartesian'`: the Sun is the origin.
- `basisuEncodeLevel(codes, dims, format)` takes `astc6 | bc4 | bc7`; the number of channels follows from `codes.length`. `rgba8` is the interleaved bytes. BC7 is `-dds_format BC7`.
- A format row with `bricks: false` is skipped by the brick builder. A brick is empty when all its interleaved codes are 0.
- The crop-loss check runs only where the box is smaller than the grid.
- The three shipped fields must build byte-identical files: check by rebuilding `mcpm-2mrs` at one level into the scratchpad and comparing.

- [x] Tests: `keeps four channels apart and in order`: a 12×12×1 level with r, g, b and a in four different constant codes and a second with **colour but alpha 0**, through `basisuEncodeLevel` for `astc6` and `bc7`, decoded with `basisu -unpack`; every channel within 4 codes. Skipped with a message where `basisu` is missing, like the existing encode test.
- [x] Tests for `nebulaRotation` with the Pillars' numbers: z axis times 1 points from the nebula to the Sun within 1e-9; the box point `[0, 0, -1690]` lands on the seed row's position; +y is 2.6° from north; **the side**: Webb's image has its up direction on the side of north that `rollDeg`'s sign says (ESA Webb page: "North is 2.6° right of vertical"), so north has a positive box-x component for a positive roll; and east has a negative box-x component (the sky from inside is not mirrored).
- [x] Implement. Commit `feat(volume): four-channel pyramids and bricks`.
- [x] `npm run build-nebula -- pillars-of-creation` (levels 2 and 3, three formats). Commit nothing from `public/data`.

### Task 4: The slot and the source row

**Files:**
- Create: `src/@types/data/volume/NebulaVolumeSourceEntry.d.ts`, `src/layers/nebulae/sources/{pillars-of-creation,nebulaSourceRows}.ts`, `src/layers/nebulae/@types/{NebulaId,NebulaVolume,NebulaeAssetKey,NebulaeRuntime,NebulaeSettings}.d.ts`, `src/layers/nebulae/volume/load/{createNebulaVolumeSlot,nebulaeAssetRows}.ts`, `src/layers/nebulae/volume/data/{nebulaBaseLevelByTier,nebulaRegionBricksByTier}.constants.ts`, `src/layers/nebulae/volume/plan/nebulaeRegionPlanner.ts`, `src/layers/nebulae/visibility.ts`, `src/layers/nebulae/state/{slices.ts,nebulae/{initialState,selectors,slice}.ts}`
- Modify: `src/@types/data/SourceEntry.d.ts`, `src/compositions/{appSources,appSettingsSlices,appVisibility}.ts`
- Tests: `tests/layers/nebulae/sources/nebulaBands.test.ts`, plus the registries' exhaustive tests

**Contract:**

```ts
type NebulaVolumeSourceEntry = SourceEntryBase & {
  readonly type: 'nebulaVolume';
  readonly binBaseName: string;
  readonly look: NebulaLook;
};
type NebulaVolume = PlacedVolume & Pick<NebulaVolumeSidecar, 'emission' | 'extinction'>;
type NebulaeSettings = { enabled: boolean }; // true at start
```

- Visibility: one show entry, key `nebulae`, band `pillars: { from: 'pillars-of-creation', out: [150 pc, 250 pc] }`. Asset rows: near gate on that band, `edge: 'out'`, `lead` 1.2, `release` 2; `gates: 'nebulae'`; plus the jitter mask, as `interstellarDustAssetRows`.
- The slot refuses a sidecar whose curves are not `cbrt`, naming the file.
- Base level: `{ small: 3, medium: 2, large: 2 }`; region bricks `{ small: 5, medium: 5, large: 8 }`; channels `rgba`.
- [x] Test `no two nebulae's bands overlap`: over the source rows, the distance between places exceeds the sum of the outer band edges; and every row has a band.
- [x] Commit `feat(nebulae): the source row, its slot and its band`.

### Task 5: The march and the composite

**review: yes**

**Files:**
- Create: `src/services/gpu/shaders/nebula/{io,vertex,fragment}.wesl`, `src/layers/nebulae/march/{@types/*,render/nebulaRenderer.ts,render/{pipelines,layouts,uniforms,draw}/*,data/*,passes/{nebulaPass,nebulaUpsamplePass}.ts,present/deriveNebulaLiveness.ts}`, `src/layers/nebulae/{layer,create,destroy,frame}.ts`, `src/services/gpu/renderers/upsample/render/{overUpsampleRenderer.ts,pipelines/overUpsamplePipeline.ts}`
- Modify: `src/compositions/app.ts`, `src/data/rendering/frameSections.ts`, `docs/RENDERER.md`, the frame-order tests

**Uniforms** (`NebulaUniforms`, written through its generated layout): `cam` (viewProj, viewportPx, pxPerRad), `modelMatrix`, `invModelMatrix`, `cameraPosWorld`, `emissionTop`, `extinctionTop`, `exposure`, `emissionScale`, `extinctionScale`, `steps`, `jitterIndex`, `baseVoxelMpc`, `fade`. One block per view slot.

**March:** the box cube with front faces culled, as `scalarVolume`. Ray parameter `t` in Mpc. Per step:

```
code    = sampleVolume(...).value                       one read, two in a fading shell
ext     = extinctionTop · code.a³ · extinctionScale     per pc
em      = emissionTop · code.rgb³ · emissionScale       per pc
Δτ      = ext · Δs_pc
T'      = T · exp(−Δτ)
L      += T · em · Δs_pc · (Δτ < 1e-3 ? 1 − Δτ/2 : (1 − exp(−Δτ)) / Δτ)
stop when T < 0.01
out     = vec4(L · exposure, 1 − T) · fade
```

Step edges are log-spaced with a bias, so steps grow with distance and never fall under about a voxel:

```
t_i = (tMin + b) · ((tMax + b) / (tMin + b))^(i / steps) − b      b = steps · baseVoxelMpc
```

The base voxel, also while a region draws: a bias on the native voxel made the step rule jump when a region arrived and stretched the far steps. The phase covers each step over the frames, so the running mean still resolves native voxels. One sample per step at the blue-noise phase inside it; `Δs` is the step's own length. Steps `{ small: 64, medium: 128, large: 192 }`, sample cap `{ small: 8, medium: 16, large: 16 }`.

**Target and order:** `nebula`, `HDR_TARGET_FORMAT`, scale 2, clear 0, `retained`; `restartPlanner: 'nebula-accumulation'`. A SCENE plan line `nebula-accumulation`, a PRELUDE plan line `nebulae-region`, a render line for `nebula` on NEAR0 beside `dust-glow`'s, and `'nebula-upsample'` between `'star-upsample'` and `'structure-markers-near'` with a comment on why there.

**Blend:** the march draws weighted additive after the decay triangle, reusing `WEIGHTED_ADDITIVE_BLEND` and `volumeDecayPipeline`; the composite is `createOverUpsampleRenderer`, a sibling of `createAdditiveUpsampleRenderer` with the same shader, layout and sampler and `PREMULTIPLIED_OVER_BLEND`. Its header says what the additive one's says about the target, with the difference named.

**Accumulation key:** tier, pipelines ready, fade rounded to 1/1024, the slot's `loadedAtMs`, the region draw, the look. A new helper beside the planner, not `volumeAccumulationKey`.

- [x] Load the `renderer` and `wesl-shaders` skills; read `docs/RENDERER.md` first.
- [x] No new unit test beyond what the registries and the shader link tests demand; the picture is checked in Task 7.
- [x] Commit `feat(nebulae): the march, its running mean and the composite`.

### Task 6: Switch, card, docs, perf poses

**Files:** `src/layers/nebulae/controls/ui/*` or the settings slot the one-switch Layers use, `tools/perf/perfScenarios.ts`, `docs/{DATA,RENDERER}.md`, `tools/nebulae/README.md`, `ATTRIBUTIONS.md`

- [x] One switch, "Nebulae", in the settings panel, on by default, found by the settings search like its neighbours. Read `ui-ux.md` and load `create-component` first.
- [x] Perf poses `nebula-pillars-5pc`, `nebula-pillars-between`, `nebula-pillars-inside`, captured in the running app.
- [x] Commit `feat(nebulae): the switch, the perf poses and the docs`.

### Task 7: Full bake, look, checks (controller)

- [x] `--finest 0` bake, `build-nebula-bricks`, manifest; delete the level 0 `.npy` files after the bricks are checked.
- [x] Tune `look.json` so the view from the Sun matches Webb's image through the app's tone curve.
- [ ] Shots and links for the spec's visual checks 1 to 4, as dash checks.
- [x] `npm run perf` at the three new poses and at `dust-sun-ophiuchus` and `full-survey`. Budget 2.5 ms for march plus upsample at 1080p, medium. Over it: fewer steps, then scale 3. Measured with level 0 streaming at 2800x1800, medium, one-pass overhead included: march 2.0 / 3.9 / 3.6 ms and composite up to 0.7, so 1.1 to 1.9 ms at 1080p by pixel count.
- [ ] Owner, before the merge: `npm run sync-r2-secure` for the volume and the structure catalog.

## Definition of Done

- **Deliverables:** `npm run bake-nebula`, `build-nebula`, `build-nebula-bricks`; the `nebulae` Layer; the `pillars-of-creation` seed row, place, recipe and look; `docs/DATA.md` and `docs/RENDERER.md` rows.
- **Observable:** searching "Pillars of Creation" flies there and shows the nebula; from the Sun's side it matches Webb's image; from the side and behind it is solid; stars behind it dim; rings and labels stay on top.
- **Observable:** flying from 250 pc in: a fade, no pop; bricks sharpen it close by; at rest the grain converges.
- **Observable:** the switch turns it off at once; at the default pose no nebula file is fetched.
- **Deferred:** the workbench (next PR), nested levels, Orion, stars inside the nebula, a check on Safari and the phone.
