# Nebula volumes prep: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development, under `docs/superpowers/conventions/sdd-execution.md`. Steps use checkbox (`- [ ]`) syntax.

**Shipped 2026-12-28** (PR #1281). The three live sidecars carry `rotation` since that day.

**Goal:** the shared volume code can carry a four-channel, tilted volume. Nothing on screen changes.

**Architecture:** three refactors, one commit each: volume formats per channel kind; a sidecar's box apart from its value coding, with a rotation; `sampleVolume` returning the whole texel. The nebula Layer, bake and RGBA encoder come in the next PR.

**Spec:** `docs/superpowers/specs/2026-12-27-nebula-volumes-design.md`, "Ground preparation". The spec stays in `specs/` when this plan completes: stage 1 is not built yet.

## Global constraints

- One PR from branch `worktree-pillars-of-creation-volume`, serial dispatches in this worktree.
- Commit with explicit `git add <paths>`. New files follow `.claude/rules/` (one symbol per file, types in `@types/`).
- No task writes to `public/data`; the shipped sidecars are Task 4's.
- Out of scope: the RGBA encoder in `basisuEncodeLevel`, the builders' RGBA path, `baseLevel: 3`, anything named nebula.

## Review focus

1. **A sidecar without `rotation`** (old desktop mirror, cached manifest) must fail with the file's name, not draw a NaN matrix. Pinned in Task 2.
2. **The empty block per channel kind.** The single-channel ASTC block decodes to alpha 1; reused for RGBA it means solid dust.
3. **The cosmic web's gain** must reach the renderer exactly as before, at both base levels. Pinned in Task 2.
4. **Load order for the dust slot:** the code-curve check still comes before the pyramid download.

---

### Task 1: Volume formats per channel kind

**Files:**
- Create: `src/@types/data/volume/VolumeChannels.d.ts`, `src/@types/data/volume/VolumePyramidFormats.d.ts`
- Modify: `src/@types/data/volume/VolumePyramidFormat.d.ts`, `src/@types/data/volume/VolumePyramidFormatRow.d.ts`, `src/data/volume/volumePyramidFormats.ts`, `src/data/gpu/textureBytesPerTexel.ts`, `src/utils/volume/pickVolumePyramidFormat.ts`, `src/services/engine/phases/initGpu.ts:46`, `src/services/loading/volume/loadVolumePyramid.ts:35`, `src/services/loading/volume/detailRegion/load/{createDetailRegion,createDetailRegionHost}.ts`, `src/@types/loading/volume/detailRegion/{DetailRegionDeps,DetailRegionHostDeps}.d.ts`, `src/layers/{interstellarDust,cosmicWebDensity}/create.ts`, `tools/volumes/{buildVolumePyramid,buildVolumeBricks}.ts`
- Tests: `tests/utils/volume/pickVolumePyramidFormat.test.ts`, `tests/services/loading/volume/detailRegion/load/{createDetailRegion,createDetailRegionHost,createBrickTextureStore}.test.ts`

**Contract:**

```ts
type VolumeChannels = 'r' | 'rgba';
type VolumePyramidFormat = 'astc6' | 'bc4' | 'bc7' | 'r8' | 'rgba8';
type VolumePyramidFormatRow<F extends VolumePyramidFormat = VolumePyramidFormat> = {
  readonly format: F;
  /** Whether level 0 exists as bricks in this format; without them the base is all there is. */
  readonly bricks: boolean;
  // gpuFormat, blockEdge, features, zeroBlock: unchanged
};
type VolumePyramidFormats = {
  readonly r: readonly VolumePyramidFormatRow<'astc6' | 'bc4' | 'r8'>[];
  readonly rgba: readonly VolumePyramidFormatRow<'astc6' | 'bc7' | 'rgba8'>[];
};
const VOLUME_PYRAMID_FORMATS: VolumePyramidFormats;
function pickVolumePyramidFormat(features: ReadonlySet<string>, channels: VolumeChannels): VolumePyramidFormatRow;
// DetailRegionDeps and DetailRegionHostDeps gain: readonly channels: VolumeChannels;
```

The `r` rows keep their values and get `bricks: true`. The `rgba` rows, in this order:

| format | gpuFormat | blockEdge | features | bricks | zeroBlock |
|---|---|---|---|---|---|
| `astc6` | `astc-6x6-unorm` | 6 | the ASTC pair | true | `fc fd ff ff ff ff ff ff` then 8 zero bytes |
| `bc7` | `bc7-rgba-unorm` | 4 | the BC pair | true | `40` then 15 zero bytes |
| `rgba8` | `rgba8unorm` | 1 | none | false | 4 zero bytes |

The BC7 block is mode 6 with everything at zero; basisu decodes it to RGBA 0. An all-zero BC7 block names a reserved mode, and basisu decodes it to noise, so the comment on the row says why the `40` is there. `TEXTURE_BYTES_PER_TEXEL['bc7-rgba-unorm']` is `16 / 16`.

- [x] Rewrite the `pickVolumePyramidFormat` tests' helper to take channels; the four existing cases run on `'r'`.
- [x] Add `RGBA takes BC7 where a single channel takes BC4` (BC pair present: `'rgba'` → `bc7`, `'r'` → `bc4`) and `RGBA without features picks rgba8`.
- [x] Add to `createDetailRegion.test.ts`: `a format without bricks builds no region and fetches no index`: a device without features, `channels: 'rgba'`; assert one fetch at most (the sidecar), `frame()` returns `{ draw: null, busy: false }` once settled, no `console.warn`.
- [x] Implement. `loadVolumePyramid` passes `'r'` for now; Task 2 makes it an input. Both Layers' hosts pass `channels: 'r'`. `initGpu` asks for the features of both lists. The two builders loop over `VOLUME_PYRAMID_FORMATS.r`.
- [x] `npm run typecheck:fast`; run the four test files. Commit `refactor(volume): pyramid formats are listed per channel kind`.

### Task 2: The box apart from the value coding, with a rotation

**review: yes**

**Files:**
- Create: `src/@types/data/volume/VolumePyramidGeometry.d.ts`, `src/@types/data/volume/VolumePyramidLoad.d.ts`, `src/@types/rendering/PlacedVolume.d.ts`, `src/utils/volume/volumePyramidGain.ts`, `tests/utils/volume/volumePyramidGain.test.ts`, `tests/services/loading/volume/fetchVolumePyramidSidecar.test.ts`
- Modify: `src/@types/data/volume/VolumePyramidSidecar.d.ts`, `src/@types/rendering/GpuVolume.d.ts`, `src/utils/volume/{volumePyramidPlacement,volumePyramidLevels}.ts`, `src/services/loading/volume/{fetchVolumePyramidSidecar,loadVolumePyramid}.ts`, `src/services/loading/volume/detailRegion/load/createDetailRegion.ts`, `src/layers/cosmicWebDensity/densityCubes/load/createCosmicWebDensityFetcher.ts`, `src/layers/interstellarDust/volume/load/createDustVolumeSlot.ts`, `src/layers/interstellarDust/volume/@types/DustVolume.d.ts`, `src/layers/interstellarDust/glow/present/dustGlowVolume.ts`, `tools/@types/volumes/VolumePyramidFieldRow.d.ts`, `tools/volumes/data/volumePyramidFields.ts`, `tools/volumes/buildVolumePyramid.ts`, `docs/DATA.md` (the volume pyramid row's list of sidecar fields)
- Tests: `tests/utils/volume/{volumePyramidPlacement,volumePyramidLevels}.test.ts`, `tests/services/loading/volume/loadVolumePyramid.test.ts`, `tests/services/loading/volume/detailRegion/load/createDetailRegion.test.ts`, `tests/layers/interstellarDust/volume/load/createDustVolumeSlot.test.ts`, `tests/helpers/volumes/writeDustBrickFixture.ts`
- Delete: `tests/layers/interstellarDust/glow/present/dustGlowVolume.test.ts` (what is left restates a constant)

**Contract:**

```ts
type VolumePyramidGeometry = {
  readonly gridDims: Vec3;
  readonly unit: VolumeUnit;
  readonly voxelSize: number;
  /** Native voxel (0,0,0)'s low corner in the box's own axes, in `unit`. */
  readonly origin: Vec3;
  readonly frame: ScalarFieldFrameKind;
  /** Unit quaternion (x, y, z, w) from the box's axes to `frame`, about the frame's origin. */
  readonly rotation: Vec4;
  readonly dataBox: { readonly originVox: Vec3; readonly dims: Vec3 };
};
type VolumePyramidSidecar = VolumePyramidGeometry & { levelMax; codeCurve; codeTop }; // as today

type PlacedVolume = Omit<GpuVolume, 'gain'>; // written out as the base; GpuVolume = PlacedVolume & { gain }
type VolumePyramidLoad = VolumePyramidRequest & {
  readonly channels: VolumeChannels;
  readonly geometry: VolumePyramidGeometry;
};

function volumePyramidPlacement(geometry: VolumePyramidGeometry, baseLevel: 1 | 2): Pick<GpuVolume, 'placement' | 'nativeBox'>;
function volumePyramidLevels(geometry: VolumePyramidGeometry, baseLevel: 1 | 2, gpuFormat: GPUTextureFormat): readonly VolumePyramidLevel[];
function volumePyramidGain(sidecar: Pick<VolumePyramidSidecar, 'levelMax' | 'codeTop'>, baseLevel: 1 | 2): number;
function fetchVolumePyramidSidecar<S extends VolumePyramidGeometry = VolumePyramidSidecar>(binBaseName: string, signal: AbortSignal): Promise<S>;
function loadVolumePyramid(device: GPUDevice, load: VolumePyramidLoad, signal: AbortSignal, onProgress): Promise<PlacedVolume>;

type VolumePyramidFieldRow = VolumePyramidGeometry & { id; npy; nativePeak; codeTop; codeCurve; zeroBelowRaw }; // as today
type DustVolume = PlacedVolume & { readonly codeTop: number };
```

**Behaviour:**

- The loader no longer fetches the sidecar: its two callers do, and hand it the geometry. The cosmic web's fetcher then adds `gain: volumePyramidGain(sidecar, req.baseLevel)`; the dust slot adds only `codeTop`, after its curve check, which stays ahead of the load.
- `dustGlowVolume` returns `gain: 1 / EDENHOFER_DUST_ENTRY.valueCeiling`. The extinction march never read `gain`.
- `fetchVolumePyramidSidecar` throws when `rotation` is absent; the message holds the URL and the word `rotation`.
- The three field rows get `rotation: [0, 0, 0, 1]`. `buildVolumePyramid` writes the row's geometry fields and the coding fields, nothing else, into the JSON.

- [x] Tests first:
  - `volumePyramidGain.test.ts`: move the gain case out of `volumePyramidPlacement.test.ts` with its four values unchanged (1.044, 1.1131, 1.0706, 1.1807).
  - `volumePyramidPlacement.test.ts`, `a rotated box turns about the frame's origin, not its corner`: a unit-Mpc cube of 8³ native voxels of 1 Mpc with `origin: [-4, -4, -104]` (centre 100 along −z) and `rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2]`, frame `equatorial-cartesian`; `buildCubeModelMatrix(placement)` takes `[0.5, 0.5, 0.5]` to `[-100, 0, 0]` within 1e-4.
  - `fetchVolumePyramidSidecar.test.ts`, `refuses a sidecar without a rotation, naming the file`.
  - `createDustVolumeSlot.test.ts`: delete `commits the pyramid at gain 1`; the other two cases stay.
- [x] Implement; add `rotation` to every sidecar literal in the tests listed above.
- [x] `loadVolumePyramid.test.ts`: the fetch order case expects the three level files only.
- [x] `npm run typecheck:fast`; run the listed tests plus `tests/tools/volumes` and `tests/layers/{interstellarDust,cosmicWebDensity}`. Commit `refactor(volume): a sidecar's box is apart from its values, and carries a rotation`.

### Task 3: `sampleVolume` returns the whole texel

**review: yes**

**Files:** `src/services/gpu/shaders/lib/volumeSample.wesl`, `src/services/gpu/shaders/scalarVolume/fragment.wesl:92`, `src/services/gpu/shaders/dustExtinction/fragment.wesl:94`

**Contract:** `VolumeSample.value: vec4<f32>`. The three reads in `sampleVolume` drop `.r`; both marches read `fieldSample.value.r`. The number of texture reads per step stays one, two in a fading shell. The file header and the "scalar-field read" comment say a read returns the texel, one channel or four.

- [x] Load the `wesl-shaders` skill's rules before editing.
- [x] Implement. No new test: `dustExtinction.parity.test.ts` and the shader link tests cover it.
- [x] `npm run typecheck:fast`; run `tests/services/gpu/shaders`. Commit `refactor(volume): a volume read returns the whole texel`.

### Task 4: Shipped sidecars and the before/after check (controller and owner)

**Files:** none in the repo.

- [x] Before Task 1: from this worktree's own dev server, shots at `dust-sun-ophiuchus`, the same pose in the glow view, and one cosmic-web pose with the density on, plus `npm run perf -- --url <server>` at `dust-sun-ophiuchus`, `dust-radcliffe-500pc` and `full-survey`.
- [x] Owner, in the main checkout (the manifest builder refuses linked trees), after Task 2:

```bash
node -e 'const fs=require("fs"),d="public/data/volume-pyramid/v2/";for(const f of fs.readdirSync(d).filter(f=>f.endsWith(".json"))){const s=JSON.parse(fs.readFileSync(d+f,"utf8"));s.rotation??=[0,0,0,1];fs.writeFileSync(d+f.split(".")[0]+".json",JSON.stringify(s))}' && npm run build-data-manifest
```

  Three sidecars get a new hash; every other file keeps its name. Older branches ignore the extra field.
- [x] Repeat the shots and the perf run. Images must match apart from per-frame noise; GPU ms within run-to-run noise. A slower march halts the landing.
- [x] Owner syncs R2 (`npm run sync-r2-secure`) **before** the merge, since `main` deploys on merge. The running site ignores the extra field.

## Definition of Done

- **Deliverables:** `VolumeChannels`, `VolumePyramidGeometry`, `PlacedVolume`, `volumePyramidGain`; `channels` on the loader and the region host; `rotation` in all three shipped sidecars, locally and on R2.
- **Observable:** the dust dims stars as before; the dust glow and density views look the same; MCPM and 2MRS look the same at the small and large tiers; the fine region still streams in both.
- **Observable:** with a sidecar stripped of `rotation`, the console names the file and the volume stays off.
- **Deferred to the Pillars PR:** the RGBA encoder and builder path, base level 3, the seed-position test, everything under `src/layers/nebulae/`.
