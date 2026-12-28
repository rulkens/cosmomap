# Galaxy model architecture plan

**Goal:** one value says what a galaxy is, one says how it is drawn, one model runs. Covers steps 1 to 5 of the
[spec](../specs/2026-12-22-galaxy-model-architecture-design.md) in full; steps 6 to 10 get a paragraph each and their own plan later.

**Branch:** everything lands on `worktree-galaxy-dust-map-fidelity`. No separate PRs, no push from an implementer.

## Rules for every task

- **Same** means `npm run galaxy-renderer:bench -- compare <before> <after>` reports no channel more than one 8-bit step apart
  over ten presets x three poses (Task 1). A task marked **Same** shoots before its first edit and compares before its commit.
- `data/raw/galaxy-dust/` is not in git. Scripts that write there take the folder as an argument; an implementer runs them on a copy,
  and the coordinator runs them once in the effort checkout after the merge. Say the exact command in the hand-back.
- Never open or tune on the held-out galaxies `ngc1566`, `ngc1433`, `ngc4303`, `ngc5068`.
- Never edit `data/seeds/galaxy_structures/dust-ngc1300.json`: the owner is editing it.
- App and workbench work after every task. Code marked **temporary** names the task that deletes it.
- `Galaxy` lengths are shares of the outer radius unless the name says otherwise; the model unit is 1 666.7 pc.

### Open PR #1250 (fluid steps over frames): stay out of its files

It edits `field/stages/{@types/{FieldStage,FieldStageContext,FieldState}.d.ts, utils/{createFieldState,fieldDrawable,fieldStageContext,releaseField,runFieldStages,syncField}.ts}`,
`field/data/galaxyFieldStages.constants.ts` and the fluid files of `field/ismMap/`. Map therefore gets its own files **beside** them. What cannot be avoided:

| Where | Overlap | On merge |
| --- | --- | --- |
| `syncField.ts` (Task 3, undone in Task 10) | the two `runFieldStages(...)` calls take a table variable | keep both sides |
| `fieldDrawable.ts` (not edited) | the PR waits for `state.ismMap.committed()`, which Map's rows never load, so Map would never appear | from Task 9 each model asks its own `drawable`; if the PR lands before that, do Task 9's `mapDrawable` in the merge |
| `ismMap` stage row (Task 21) | we delete the `dust` branch, the PR rewrites the rest | take the PR's row; the network branch is gone either way |
| `syncField.ts`, `createFieldState.ts`, `releaseField.ts` (Task 21) | we delete the dust column, the PR adds `ismMap` | delete ours, keep theirs |

### Work landing meanwhile

- **Map resolution sliders** (dust column, cloud shape, near window, light map). If they land as `render.*`, Task 10 takes them as
  `MapLook.quality` numbers; if not, `quality` starts at today's constants. Either way a texture's size is part of its key in the set.
- **Midplane band fix** in the dust march: merge it before Task 7. Its uniforms or bake inputs move into `mapDustLayerOf` unchanged.
- **View links on `ui.loaded`**: Task 18 keeps `ui.loaded` as the "as loaded" value and only changes its type, so a link stays "loaded + difference".

## Dispatches

One agent and one worktree each. Merge back in the order shown.

| Dispatch | Tasks | Runs | Owns |
| --- | --- | --- | --- |
| **A. Ground** (Opus) | 1 to 5 | first, alone | bench, model value, Map's stage table, all shared types and file moves, the temporary converter |
| **B. Map drawing** (Opus) | 6 to 10 | after A, beside C and D | `field/mapModel/`, `lightGuide/`, `dustNet/`, `dustWindow/`, `field/{render,utils}/`, the host call sites |
| **C. Authoring** (Opus) | 11 to 15 | after A, beside B and D | `src/layers/milkyWay/document/` parser, `field/guideDonor/`, `field/structure/`, `tools/galaxy-dust/`, `tools/galaxy-shapes/`, seeds |
| **D. Sliders and adapters** (Sonnet) | 16, 17 | after A, beside B and C | new files in `src/layers/milkyWay/document/` |
| **E. Switch-over** (Opus) | 18 to 21 | after B, C and D | `tools/galaxy-renderer/src/`, the app's loader, deletions |

B, C and D share one file: `src/services/taskPool/taskRegistry.ts`, where B and C each add one row. Everything two of them need is made in A.
Inside `document/`, C owns `parse*`, `serialize*`, `assemble*`, `invent*`;
D owns `galaxyMeasures*`, `editGalaxy*`, `arm*Of`, `scaleLengthOf`, `fieldParamsOf*` and `fieldTuningOf*`. A blocked agent asks; it does not edit another's files.

---

## Dispatch A: ground

### Task 1: The same-picture check

**Files:** `tools/galaxy-renderer/bench/{bench,server,benchPoses}.ts`, `bench/page/main.ts`, `bench/utils/maxPixelStep.ts` (new), `bench/samePresets.constants.ts` (new),
`@types/bench/BenchPageApi.d.ts`, `tools/galaxy-renderer/README.md` (Bench), `tests/tools/galaxy-renderer/bench/utils/maxPixelStep.test.ts` (new)

The bench merges its own JSON patches; it cannot load a preset the way the workbench does. Give the page a store wired with
`connectEngineBridge`, so a preset goes through `loadGalaxyPreset`, and the check exercises the code it guards.

```
B same --presets <dir> --out <dir>      # 30 PNGs: <preset>-<pose>.png, 900 px
B compare <dirA> <dirB>                 # any two folders of same-named PNGs, app shots too
  → { ok, pairs, worst: [{ name, maxStep, changedPixels }] }   exit 1 when maxStep > 1
```

- Presets: `ic5332 m51 ngc0628 ngc1300 ngc1365 ngc3351 ngc4254 ngc4321 ngc4535 ngc5248`. Poses: `out-face`, `out-20`, `low-core` (existing names; the last also fills the near window).
- `maxPixelStep(a: Uint8Array, b: Uint8Array): { maxStep: number; changedPixels: number }`, RGB only.
- App half, documented in the README: `npm run shot` on one pinned link (fixed `t` and `pose`) with the Milky Way whole in view, twice, then `B compare`.

- [x] `maxPixelStep reads the worst channel, not the mean`: one pixel off by 3 in blue among equal ones → `{ maxStep: 3, changedPixels: 1 }`.
- [x] `maxPixelStep ignores alpha`.
- [x] Two runs of the same build pass `compare`. If they do not, find what is unsettled; do not raise the bar.
- [x] Two app shots of the same build: when their difference exceeds one step, write that floor in the README as the app's bar.
- [x] Break it on purpose (bulge size +1%): `compare` must fail.

### Task 2: One `model` value reaches the engine

**review: yes** · **Same**
**Files:** `src/@types/galaxy/GalaxyModelName.d.ts` (new), `src/layers/milkyWay/field/host/@types/{FieldHostTuning,MilkyWayPreset}.d.ts`,
`field/host/utils/{milkyWayFieldHostTuningFor,loadMilkyWayPreset}.ts`, `field/stages/utils/fieldMixtureInputOf.ts`, `field/mixture/@types/GalaxyFieldMixtureInput.d.ts`,
`field/data/fieldCalibration.ts`, `field/utils/{hasGalaxyMaps.ts (new),dustLayerFor.ts}`, `field/data/galaxyFieldStages.constants.ts` (two `wanted` lines),
`tools/galaxy-renderer/@types/{data/GalaxyModel.d.ts (deleted),engine/RenderSettings.d.ts}`, `tools/galaxy-renderer/src/engine/{createGalaxyEngine.ts,frame/fieldHostRender.ts}`,
`tools/galaxy-renderer/src/data/{galaxyModels,defaultRenderSettings}.ts`, `tools/galaxy-dust/fitReferenceGalaxy.ts`, `tools/galaxy-renderer/README.md`, tests naming `mapReadDust`

```ts
export type GalaxyModelName = 'map' | 'field' | 'sprites';
```

- The workbench type moves; the unrelated type in `createGalaxyModel.ts` keeps its name:
  `npm run move-files -- tools/galaxy-renderer/@types/data/GalaxyModel.d.ts src/@types/galaxy/GalaxyModelName.d.ts`, then
  `npm run refactor -- rename src/@types/galaxy/GalaxyModelName.d.ts#GalaxyModel GalaxyModelName`, then
  `npm run refactor -- rename tools/galaxy-renderer/src/data/galaxyModels.ts#GALAXY_MODELS GALAXY_MODEL_NAMES`.
- `FieldHostTuning.model: GalaxyModelName` replaces `render.mapReadDust`; `GalaxyFieldMixtureInput.model` replaces `mapReadDustWanted`.
  The setting `RenderSettings.mapReadDust` goes. The app's loader reads `r.model`, else `r.mapReadDust ? 'map' : 'field'`; no app setting changes (`renderer: 'v1' | 'v2'` stays until step 8).
- `hasGalaxyMaps(fieldTuning): { dust: boolean; light: boolean }` is the engine's one reading of which maps exist, with `mapDrivesOf`'s rules
  (dust: a measured guide, or `dustGen` with donor maps; light: `lightGuideFor`). `dustLayerFor` and the two bake rows ask `model === 'map' && hasGalaxyMaps(..).dust`.
  The panels keep `useMapDrives` until Task 18.
- Sprites: `drawFrame` skips the model request, `syncField` and the plan. It does not pass `null`, which would free the textures and make switching back slow. `pending` is then false.

- [x] Update `milkyWayFieldHostTuningFor.test.ts` to the `model` value. Add `a preset that names no model keeps its map dust`: `{ r: { mapReadDust: true } }` → `model: 'map'`.
- [x] Same, plus the app's shipped Milky Way.
- [x] `B perf` for `sprites`, before and after: report both in ms.

### Task 3: Map has its own stage rows

**review: yes** · **Same**
**Files:** `src/layers/milkyWay/field/data/mapStages.constants.ts` (new), `field/stages/utils/{stagesFor.ts (new),syncField.ts}`,
`tests/layers/milkyWay/field/stages/utils/stagesFor.test.ts` (new)

Map today also scans two placement tables, runs six orientation dispatches and places invisible dust clouds. Its table:

| Row (existing name) | after | key |
| --- | --- | --- |
| `ismMap` | none | geometry, `dustGen`, `ctx.dust?.column` |
| `bake:dustColumn` | `ismMap` | none |
| `bake:dustShape` | `bake:dustColumn` | as today |
| `upload:field`, `upload:hii`, `upload:light` | none | as today |

- `MAP_STAGES: readonly FieldStage[]`, beside `GALAXY_FIELD_STAGES`, which is not edited. The Map `ismMap` row writes the network's column, or clears the map while there is none; no fluid.
- `stagesFor(input): readonly FieldStage[]`: `MAP_STAGES` when `model === 'map'` and the galaxy has both maps, else `GALAXY_FIELD_STAGES`.
  **Temporary** (Task 21): galaxies shown as Map without both maps (S0, E, irregular, the `-dust-only` presets) still need Field's rows.
- The ledger is keyed by row name, so a change of table clears `ledger.keys`; tokens stay.
- Rows that are the same in both are picked out of `GALAXY_FIELD_STAGES` by name, not copied.
- `MAP_STAGES` is **temporary** (Task 10, where the set replaces rows that overwrite textures in place). It exists so Tasks 6 to 8 can change Map's steps without touching Field's.

- [x] `a mapped galaxy places no clouds`: `stagesFor` of a measured input holds no row named `scan:*`, `orientation:*` or `place:*`.
- [x] `every row runs after rows of its own table`: for both tables, each `after` name appears earlier.
- [x] `switching model runs every row of the new table once`, through `runFieldStages` with fake rows.
- [x] Before the network's first column lands, the workbench shows the old picture or none, never a fluid pattern. Look at one preset switch.
- [x] `B perf` on `m51`, before and after: a drag of dust thickness and a still frame, in ms.

### Task 4: The shared types, the map codec and the file moves

**review: yes**
**Files:** `src/@types/galaxy/{Galaxy,GalaxyDisc,GalaxyDiscWarp,GalaxyBulge,GalaxyBulgeShell,GalaxyBar,GalaxyBarBlob,GalaxyHalo,GalaxyDust,GalaxyMaps,GalaxyMap,GalaxyMapGrid,GalaxyMapKind,GalaxyMapEdge,GalaxyHiiRegion,GalaxyValueName,GalaxySource}.d.ts` (new),
`src/utils/galaxy/{encodeGalaxyMap,decodeGalaxyMap,unitsOfKpc}.ts` (new), `tests/utils/galaxy/galaxyMap.test.ts` (new), every file naming `GalaxyTracedCurve` or `GalaxyTracedNode` (renamed),
`src/layers/milkyWay/document/@types/{GalaxyDocument,GalaxyDocumentView,GalaxyLook,MapLook,MapQuality,FieldLook,FieldQuality,SpritesLook,SpriteCloudLook,OldModelRecipe,SpiralRecipe,GalaxyCameraPose,GalaxyReadoutName}.d.ts` (new); moved: `ShapeValueName`, `ShapeGroup`, `ShapeDistribution`, `shapeDistributions`, `shapeCorrelations`, `shapeSources`, `shapeUnits`, `shapeParamOf`, `shapeRealOf`, `warpFromAngle`, `warpDegrees`

`npm run refactor -- rename src/@types/galaxy/GalaxyTracedCurve.d.ts#GalaxyTracedCurve GalaxyCurve`, and `GalaxyTracedNode` → `GalaxyCurveNode`: invented arms are not traced. `kind` gains `'barLane'`.

```ts
export type Galaxy = {
  readonly id: string;
  readonly name: string;
  readonly hubbleType: string; // shown; no drawing step reads it
  readonly seed: number;
  readonly radiusKpc: number; // the one real size
  readonly disc: GalaxyDisc;
  readonly bulge: GalaxyBulge; // light 0 = none
  readonly bar: GalaxyBar; // light 0 = none
  readonly halo: GalaxyHalo; // light 0 = none
  readonly arms: readonly GalaxyCurve[];
  readonly dust: GalaxyDust;
  readonly maps: GalaxyMaps;
  readonly sources: Readonly<Record<GalaxyValueName, GalaxySource>>;
};
/** `light` is a part's own, 1 = all of the Milky Way's. `gr` is a part's dust-free mean g-r. */
export type GalaxyDisc = {
  readonly light: number; readonly youngShare: number; readonly lineShare: number; // both of `light`
  readonly gr: number; readonly height: number; readonly warp: GalaxyDiscWarp;
};
export type GalaxyDiscWarp = { readonly height: number; readonly start: number; readonly twist: number };
export type GalaxyBulge = {
  readonly light: number; readonly radius: number; // half its light, seen face-on
  readonly flattening: number; readonly gr: number; readonly shells: readonly GalaxyBulgeShell[];
};
/** Shapes: `sigma` in bulge radii, shares sum to 1, `gr` is added to the bulge's. */
export type GalaxyBulgeShell = { readonly sigma: number; readonly share: number; readonly gr: number };
export type GalaxyBar = {
  readonly light: number; readonly length: number; readonly width: number; readonly height: number;
  readonly angle: number; readonly gr: number; readonly blobs: readonly GalaxyBarBlob[];
};
/** Shapes, in the bar's own length, width and height; shares sum to 1. */
export type GalaxyBarBlob = { readonly offset: number; readonly along: number; readonly across: number; readonly polar: number; readonly share: number };
export type GalaxyHalo = { readonly light: number; readonly radius: number; readonly flattening: number };
export type GalaxyDust = { readonly meanAv: number; readonly height: number; readonly rV: number }; // height: Gaussian sigma
export type GalaxyMaps = {
  readonly dust: GalaxyMap; readonly old: GalaxyMap; readonly young: GalaxyMap;
  readonly lineLight: GalaxyMap; readonly colour: GalaxyMap;
  readonly regions: readonly GalaxyHiiRegion[]; // the line light not in `lineLight`
  readonly edge: GalaxyMapEdge; // of the light maps
  readonly curves: readonly GalaxyCurve[]; // the arms as they lie in these maps
};
export type GalaxyMap = { readonly grid: GalaxyMapGrid; readonly bytes: string }; // base64
export type GalaxyMapGrid =
  | { readonly kind: 'polar'; readonly columns: number; readonly rings: number; readonly rMin: number } // log-spaced to radius 1
  | { readonly kind: 'square'; readonly size: number }; // over -1..1
/** `fades`: measured to `radius`, then it ends. `continues`: the picture was cut there, the disc was not. */
export type GalaxyMapEdge = { readonly radius: number; readonly beyond: 'fades' | 'continues' };
export type GalaxyHiiRegion = { readonly x: number; readonly z: number; readonly share: number; readonly radiusPc: number };
export type GalaxySource = { readonly kind: 'measured' | 'published' | 'typical' | 'invented' | 'edited'; readonly from: string };
```

`GalaxyValueName` is derived: `'hubbleType' | 'radiusKpc' | 'arms' |` `disc.*`, `bulge.*`, `bar.*`, `halo.*`, `dust.*`, `maps.*` over the types' keys.

| Kind | A byte means | Reads as |
| --- | --- | --- |
| `light` (dust, old, young, line light) | `(byte / 255)^2` | area mean 1 over the disc; all zero stays zero |
| `colour` | `-0.2 + 1.6 * byte / 255`, g-r | area mean 0 |

```ts
encodeGalaxyMap(values: Float32Array, grid: GalaxyMapGrid, kind: GalaxyMapKind): GalaxyMap
decodeGalaxyMap(map: GalaxyMap, kind: GalaxyMapKind): Float32Array // the mean already out
```

In `src/layers/milkyWay/document/@types/`, since they name the old models' own settings:

```ts
export type GalaxyDocument = { readonly version: 5; readonly galaxy: Galaxy; readonly look: GalaxyLook; readonly view?: GalaxyDocumentView };
export type GalaxyLook = { readonly model: GalaxyModelName; readonly recipe: OldModelRecipe; readonly map: MapLook; readonly field: FieldLook; readonly sprites: SpritesLook };
export type OldModelRecipe = {
  readonly arms: { readonly kind: 'curves' } | ({ readonly kind: 'spiral' } & SpiralRecipe); // SpiralRecipe: the arm knobs and three arm seeds of GalaxySharedParams, all stated
  readonly bulgeFalloff: number; readonly irregularity: number; readonly youngStars: number; readonly metallicity: number; readonly scaleLength: number;
};
export type FieldLook = { readonly tuning: Pick<GalaxyFieldTuning, 'disc' | 'arms' | 'dust' | 'hii' | 'ismMap' | 'ismMapFluid'>; readonly exposure: number; readonly quality: FieldQuality };
export type SpritesLook = { readonly legacy: Required<GalaxyLegacyParams>; readonly cloud: SpriteCloudLook; readonly dustEnabled: boolean };
export type GalaxyDocumentView = { readonly camera?: GalaxyCameraPose; readonly exposure?: number; readonly colourStrength?: number };
export type MapLook = { readonly dustContrast: number; readonly dustDetail: number; readonly network: boolean; readonly sharpen: boolean; readonly quality: MapQuality };
export type MapQuality = {
  readonly light: number; readonly dust: number; readonly glow: number; // screen divisors
  readonly nearClouds: boolean;
  readonly dustColumnSize: number; readonly cloudShapeSize: number; readonly nearWindowSize: number; readonly lightMapSize: number; // texels
};
```

`GalaxyCameraPose` is `{ az, el, dist, target }`, as the workbench's `ViewPose`. `GalaxyReadoutName` is `'disc.scaleLength' | 'bulge.lightShare' | 'arms.count' | 'arms.pitch' | 'arms.strength' | 'arms.width' | 'globulars.count'`:
measured or shown, never stored. `FieldQuality` and `SpriteCloudLook` hold the keys the table in Task 18 sends to `look.field` and `look.sprites`.

**Moves**, so no later dispatch has to: `npm run move-files -- tools/galaxy-renderer/@types/data/ShapeValueName.d.ts src/layers/milkyWay/document/@types/ShapeValueName.d.ts`, and in the
same way the other types into `document/@types/`, the constants into `document/data/`, the four functions into `document/utils/`. Update `OUT` in `tools/galaxy-shapes/buildShapeDistributions.ts`.

The codec's mean is over the disc's area, the hole inside a polar grid's first ring counted at that ring's mean, as `lightGridOf`'s `coreArea` does. It is not stored.

- [x] `a scaled map is the same shape`: encoding `v` and `7 * v` decodes to equal arrays.
- [x] `the mean is by area, not by cell`: a polar map bright only in its inner ring decodes with area-weighted mean 1 (1e-5), its plain mean is not 1.
- [x] `an empty map stays empty`, no `NaN`.
- [x] `bytes survive a round trip on both grids`, all 256 values.

### Task 5: A `Galaxy` made from today's settings (temporary)

**review: yes**
**Files:** `src/layers/milkyWay/field/mapModel/utils/{galaxyOfInput,galaxyMapsOf}.ts` (new), `tests/layers/milkyWay/field/mapModel/utils/galaxyOfInput.test.ts` (new)

```ts
/** Temporary (Task 19): null when the galaxy has no light and dust maps of its own or a donor's. */
galaxyOfInput(input: GalaxyFieldMixtureInput): Galaxy | null
galaxyMapsOf(light: GalaxyLightGuide, dust: GalaxyDustMeasured | GalaxyDustGuide, curves): GalaxyMaps // stays: Tasks 12 and 13 use it
```

It states what is drawn today, in the new terms:

| Value | From |
| --- | --- |
| `radiusKpc` | `geometry.outerRadius` (the drawn size, not `dustGen.radiusKpc`) |
| `disc.light`, `bulge.light`, `bar.light` | the guide's shares of `luminosity x fluxScale`, after the central strengths; over the Milky Way's `luminosity` |
| `disc.youngShare`, `disc.lineShare`, `disc.gr` | the guide's cells by area; line share = `LINE_SHARE` ramp x `hii.brightness` |
| `bulge.radius`, `.flattening`, `.shells` | as drawn, with size knob, falloff bend and flattening applied; shell radii in the bulge's radius |
| `bar.*` | as drawn, with its length, thickness and strength factors applied |
| `halo.*` | `pushHalo` (`galaxyFieldMixture.ts:738-763`), 0 with `disc.enabled` false |
| `dust.meanAv`, `.height`, `.rV` | `fieldDustBudget`'s A_V, `heightRatio x diskHeight` with the layout's factor, `dust.rV` |
| `maps.edge` | `measuredTo` → `fades`; absent → `LIGHT_MAP_MEASURED_TO`, `continues` |

Map values keep their identity while their source arrays do, so a slider drag re-encodes nothing.

- [x] `a galaxy without maps has no Galaxy`: an S0 input → null.
- [x] `light adds up`: disc + bulge + bar equals `luminosity x fluxScale` in Milky Way units, line light apart, for a split guide with a bar.
- [x] `the bulge-size knob scales the bulge's radius only`: 1.2x the knob gives 1.2x `bulge.radius`, equal disc and bar. Its light still follows size^1.6 here; Task 6 changes that.
- [x] `an edit of the warp keeps the maps' identity`.

---

## Dispatch B: Map drawing

New folder `src/layers/milkyWay/field/mapModel/{@types,data,utils,tasks}`. Every step takes named values, never the whole `Galaxy`; that list is its cache key.

### Task 6: Light is made from the `Galaxy`

**review: yes** · **Same** at rest
**Files:** `mapModel/@types/{MapLightInputs,MapLight,MapKnot,MapCentreInputs}.d.ts`, `mapModel/utils/{mapLightOf,mapKnotsOf,mapKnotComponents,mapCentreOf,mapHaloOf,mapLightUniformsOf}.ts`,
`mapModel/tasks/mapLight.task.ts`, `src/services/taskPool/taskRegistry.ts`, `field/lightGuide/utils/{lightGuideComponents,centralGaussians,oldColourOf,lineLightOf,buildLightMapMips}.ts` and their tests, `field/subsystems/createGalaxyFieldModel.ts`

`lightGuideComponents.ts` (300 lines) computes five things at once. Split by input:

| Step | Reads | Runs |
| --- | --- | --- |
| `mapLightOf` | old, young, colour, line maps, edge, regions, `disc.light`, `.youngShare`, `.gr`, seed, `radiusKpc` | worker; returns the light pyramid and the knots in the disc plane (`MapKnot { x, z, along, across, pole, flux, tint, line }`) |
| `mapKnotComponents` | knots, `disc.warp`, `disc.lineShare`, `radiusKpc` | CPU: the warp lifts them, so a warp drag rebuilds no light |
| `mapCentreOf` | bulge, bar, `radiusKpc` | CPU, the 12 Gaussians |
| `mapHaloOf` | halo, `radiusKpc` | CPU, one component |
| `mapLightUniformsOf` | disc, `radiusKpc` | CPU, `LightMapUniformValues` (no layout change) |

- `disc.light` is starlight; H-alpha is `disc.light x lineShare` on top and goes through the existing `lineStrength` uniform. No shader change.
- **One slider, one value.** The lift of central disc light (`lightGuideComponents.ts:176-206`) and the shells' height cap read today's reference bulge, a constant, not `bulge.radius`; the `size ** 1.6` light gain goes. At rest both are what they are today.
- Until Task 10, `createGalaxyFieldModel` calls these steps for an input whose `galaxyOfInput` is not null, and `lightGuideComponents` is deleted. Galaxies with a light guide but no dust map build the same steps from `galaxyMapsOf` with an empty dust map.

- [x] `a bigger bulge leaves the disc alone`: 1.5x `bulge.radius` returns the same `mapLightOf` inputs and equal bulge light.
- [x] `a warp edit moves knots and rebuilds no light`: same knots by identity, `center[1]` changed outside `warp.start`.
- [x] `knots leave room for the regions`: total count stays 450.
- [x] Move the still-useful cases of `lightGuideComponents.test.ts` to the step that owns them; delete the rest.

### Task 7: Dust is made from the `Galaxy`

**review: yes** · **Same**
**Files:** `mapModel/@types/{MapDustInputs,MapDustNumbers}.d.ts`, `mapModel/utils/{mapDustInputsOf,mapDustLayerOf}.ts`, `field/dustNet/{tasks/dustNetInputs.task.ts,utils/dustNetInputsOf.ts,@types/{DustNetRequest,DustNetSpec}.d.ts}`,
`field/dustGen/guide/dustLayoutFor.ts`, `field/data/mapStages.constants.ts`, `tests/layers/milkyWay/field/mapModel/utils/mapDustLayerOf.test.ts` (new)

```ts
export type MapDustInputs = { readonly dust: GalaxyMap; readonly curves: readonly GalaxyCurve[]; readonly seed: number; readonly radiusKpc: number };
mapDustLayerOf(numbers: MapDustNumbers, textures): FieldDustLayer // rMax, tau = meanAv / MAG_PER_TAU, height, warp, pcPerUnit
```

- The dust grid runs from 0.02 to 1 outer radii: a constant of Map, not `ismMapGridRadius(geometry)`. No `dustFromGuide` mark on this path.
- The optical depth comes from `dust.meanAv` directly, not from `dustBudget`.
- `MapDustInputs.radiusKpc` is still the dust settings' own radius here, passed beside the `Galaxy`. **Temporary** (Task 8).
- The ten `-dust-only` presets, S0, E and irregulars keep the old request path until Task 21.

- [x] `no slider but size, seed and the maps rebuilds the network`: `mapDustInputsOf` is shallow-equal across edits of every `disc`, `bulge`, `bar`, `halo` and `dust` value.
- [x] `dust thickness does not change the amount`: `meanColumnTau` equal for two heights.

### Task 8: Dust clouds use the galaxy's real size

**Files:** `mapModel/utils/{mapDustInputsOf,mapDustLayerOf}.ts`, `tests/layers/milkyWay/field/mapModel/utils/mapDustInputsOf.test.ts`

Its own commit: the picture changes on purpose. The dust's radius is `galaxy.radiusKpc`; the second radius goes. Six presets state 10 kpc for their dust and are larger:
`ic5332` 11.1, `ngc1300` 23.8, `ngc3351` 14.1, `ngc4321` 28.5, `ngc4535` 25.2, `ngc5248` 17.2.

- [x] `compare` changes only those six; `m51 ngc0628 ngc1365 ngc4254` stay the same.
- [x] Hand back before and after of the six, face-on and 20°, for the owner.

### Task 9: The model table

**review: yes** · **Same**, app included
**Files:** `field/data/fieldModels.constants.ts` (new), `field/@types/{FieldModelRow,GalaxyFieldHost}.d.ts` (new), `field/mapModel/utils/mapDrawable.ts` (new), `field/utils/{createGalaxyFieldHost,releaseGalaxyFieldHost}.ts` (new), `src/layers/milkyWay/{create,frame,destroy}.ts`, `src/layers/milkyWay/@types/MilkyWayRuntime.d.ts`,
`field/computes/milkyWayFieldCompute.ts`, `field/passes/milkyWayFieldPass.ts`, `field/host/@types/FieldPlannerValue.d.ts`, `field/README.md`, `tools/galaxy-renderer/src/engine/{createGalaxyEngine.ts,bench/createBenchHooks.ts}`, `tests/layers/milkyWay/frame.test.ts`

```ts
export type GalaxyFieldHost = { readonly rig: FieldRig; readonly field: FieldState; readonly modelSlot: AssetSlot<FieldModelAsset | null, GalaxyFieldMixtureInput | null> };
export type FieldModelRow = {
  readonly sync: (host: GalaxyFieldHost, tuning: FieldHostTuning, requestRender: () => void) => { readonly pending: boolean; readonly drawable: boolean };
  readonly plan: (host, tuning, targetIds, eye) => FieldFramePlan;
  readonly encode: (encoder, host, args: FieldEncodeArgs) => boolean; // true = another frame is needed
  readonly composite: (pass, upsample, host, plan, targets) => void;
  readonly release: (host: GalaxyFieldHost) => void;
};
export const FIELD_MODELS: Readonly<Record<Exclude<GalaxyModelName, 'sprites'>, FieldModelRow>>;
```

- App and workbench call `FIELD_MODELS[tuning.model]` and nothing else of the field. Sprites joins the table in step 8, when the workbench's copy of the cloud pipelines goes.
- Both rows call today's functions (`syncField`, `planField`, `encodeField`, `encodeFieldComposites`). Task 10 replaces what is behind the `map` row and touches no caller.
- Each row's `drawable` is its own question, so PR #1250's wait for the first fluid map stays Field's.
- A galaxy without a `Galaxy` value uses the `field` row. **Temporary** (Task 21), in one place: `fieldModelFor(tuning)`.
- The HUD facts and `pending` read the row's result; `readout()` stops testing `render.model === 'map'`.

- [x] `a hidden model does no work`: with `model: 'map'`, a fake Field row's `sync` is never called.
- [x] `the field is released when the disk goes away`: both rows' `release` run once.
- [x] The app with the shipped galaxy, with `?milkyWayPreset=`, and after toggling `v2 → v1 → v2`.

As built: `GalaxyFieldHost`, `FieldModelRow`, `FieldModelSync` and the host helpers are under `field/host/` (the 15-files-per-folder rule).

### Task 10: One complete set, swapped whole

**review: yes** · **Same** at rest
**Files:** `mapModel/@types/{MapSet,MapState,MapSyncResult,MapWork}.d.ts`, `mapModel/utils/{syncMap,nextMapWork,mapSetOf,encodeMap,encodeMapComposites,createMapState,releaseMap}.ts`, `field/data/fieldModels.constants.ts` (the `map` row), `field/@types/GalaxyFieldHost.d.ts` (`map: MapState`),
`field/ismMap/{@types/IsmMapDef.d.ts,render/ismMapRenderer.ts,resident/utils/{ismDustColumn,ismDustShape,ismDustWindow}.ts,render/dustColumn/*}`, `field/@types/GalaxyFieldDef.d.ts`, `field/render/{galaxyFieldRenderer.ts,jobs/writeLightMap.ts,draw/drawLightMapLayer.ts,encode/encodeFieldFrame.ts,@types/FieldFrameEncodeArgs.d.ts}`,
`field/dustNet/render/dispatch/dispatchDustNetWrite.ts`, `field/dustWindow/utils/encodeDustWindow.ts`, `tests/layers/milkyWay/field/mapModel/utils/{nextMapWork,mapSetOf}.test.ts` (new)

Today the model lands, then textures are overwritten in place by separate rows, and uniforms are written from the newest sliders. A drag shows new radii on old dust.

```ts
export type MapSet = {
  readonly galaxy: Galaxy;
  readonly look: MapLook;
  readonly dust: { readonly column: GPUTexture; readonly shape: GPUTexture; readonly shapeCoarse: GPUTexture };
  readonly light: { readonly texture: GPUTexture; readonly uniforms: LightMapUniformValues; readonly centre: readonly GalaxyCentralGaussian[] };
  readonly layer: DustLayerUniformValues;
  readonly glow: { readonly packed: Float32Array; readonly segments: readonly HiiSegment[] };
};
/** What to show and what to start: draw the last complete set, finish what is running, then start the newest. */
nextMapWork(state: { drawn: MapWork | null; building: MapWork | null; done: boolean; wanted: MapWork }):
  { readonly swap: boolean; readonly start: MapWork | null }
syncMap(rig: FieldRig, bakes: FieldState, state: MapState, wanted: { galaxy: Galaxy; look: MapLook }, requestRender: () => void): MapSyncResult // { ready: MapSet | null, pending }
```

- **Two of each texture**, keyed `a`/`b` plus size in the existing keyed resources: `dustColumn`, `dustShape`, `lightMapTexture` (becomes keyed). A build writes the slot the drawn set does not hold. A part whose inputs did not move is carried over, so a bulge drag swaps in the same frame.
- The near window belongs to the camera, not the set: one texture, refilled when `set.dust` changes identity (today's `bake:dustShape` token).
- Uniform buffers and `glow` are written once, at the swap, from the set. Nothing in `encodeMap` reads sliders except the frame view.
- `MapState` sits beside `FieldState`; only `FieldState`'s noise and grain bakes are shared. Map asks for the one polar ISM texture it writes, not `ensureIsmMapResources`' fourteen.
- `encodeFieldFrame` takes the light texture as an argument in place of `lightMap: boolean`; null = no light layer.
- Leaving Map frees both slots at once; Field's textures and the shared bakes stay until the host is released.
- `galaxyOfInput` feeds `syncMap`; `MapLook` is read off today's settings by `mapLookOf(tuning, render)` (**temporary**, Task 18). `MAP_STAGES`, `stagesFor` and Map's use of `fieldAssetToDraw` go now.

- [x] `a bulge drag swaps in the same frame`; `nothing is drawn before the first set`.
- [x] `edits during a build wait, and only the newest starts`: A drawn, B building, C then D wanted → start null until B is done, then swap to B and start D. C never starts.
- [x] `another galaxy waits like any edit`: the drawn set stays until the new one is complete.
- [ ] `a build never writes a texture of the drawn set`: over 20 random edits of dust, light and look, `mapSetOf`'s new textures are not in `drawn`.
- [ ] `a new quality size rebuilds only its own part`.
- [ ] In the workbench: a 60-frame bulge drag, a size drag and a preset switch, stepped frame by frame with the bench: no frame mixes two galaxies.
- [x] Measure GPU memory (sum of texture sizes) and `B perf` in ms, before and after, at rest and during a size drag. Report both; more memory than before is a stop.

**As built (replaces the two-textures design above):** the only step that spans frames is the
network's column. So `syncMap` holds `state.committed` back until the column of a model has landed
(`nextMapWork`), then rebuilds and submits everything before that frame's encoder. There is one of
each texture, no `MapSet`, `encodeMap` or `encodeMapComposites`, and Map shares `FieldState`, the
stage runner and `encodeField`. The committed model is the set (it carries the halo, the knots,
the light map and the dust numbers); the dust map sizes apply in the same frame. The unticked
boxes name checks of the parts that were not built, or a bench drag not run.

---

## Dispatch C: authoring

### Task 11: The document and its one parser

**review: yes**
**Files:** `src/layers/milkyWay/document/data/defaultGalaxyLook.constants.ts`, `document/utils/{parseGalaxyDocument,serializeGalaxyDocument}.ts` (all new), `tests/layers/milkyWay/document/utils/parseGalaxyDocument.test.ts` (new)

```ts
parseGalaxyDocument(text: string): GalaxyDocument // throws an Error naming the first wrong value, e.g. 'maps.dust: 12288 bytes expected, 12000 found'
```

- The parser checks every number is finite, every map's byte count against its grid, curve parents in range, and that every value has a source. It fills nothing in: `DEFAULT_GALAXY_LOOK` is written into a file by whoever makes one.
- The version is 5 and nothing else is accepted.
- Curves carry an `id` and a `look` (curve editor plan, Task 1, merged before this task). Refused: a repeated id, a `look` missing from `maps.curves`, one id with two node counts.

- [x] `a document survives write and read`, deep-equal, one with a square grid and no arms.
- [x] `a missing value is named, not defaulted`: drop `disc.height` → throws with `disc.height`.
- [x] `a map of the wrong length is refused`; `an old preset is refused with its version`.

### Task 12: Invented galaxies are whole galaxies

**review: yes**
**Files:** `document/utils/{inventGalaxy,typicalGalaxy,layoutMaps}.ts`, `document/data/typicalGalaxyValues.constants.ts`, `document/tasks/inventGalaxy.task.ts` (new), `src/services/taskPool/taskRegistry.ts`, `field/guideDonor/utils/inventGalaxy.ts` (renamed), its callers and test, `tests/layers/milkyWay/document/utils/{inventGalaxy,layoutMaps}.test.ts` (new)

Pulled forward from step 6: the store cannot hold one document (Task 18) while an invented galaxy exists only inside the engine.

`npm run refactor -- rename src/layers/milkyWay/field/guideDonor/utils/inventGalaxy.ts#inventGalaxy inventSpiralMaps`

```ts
export type GalaxyDraw = Partial<Record<ShapeValueName, number>>; // one number a name, in SHAPE_DISTRIBUTIONS' units
inventGalaxy(hubbleType: string, seed: number, draw: GalaxyDraw, library: { donors; irregulars }): Galaxy
layoutMaps(layout: GalaxyDiscLayout, grid: GalaxyMapGrid): Pick<GalaxyMaps, 'dust' | 'old' | 'young' | 'colour'> // the layout's blobs as cells
```

| Type | Maps from |
| --- | --- |
| spiral, barred | `inventSpiralDonor` (bulge, bar, A_V) and `unpaintedMaps` |
| irregular | `inventIrregularLight` (square grid) + the irregular layout's dust |
| lenticular, elliptical | `lenticularLayout` / `ellipticalLayout` through `layoutMaps`; no arms; elliptical `disc.light` 0, bulge from its shells |

- `typicalGalaxy(hubbleType)` gives every value no draw and no map states: medians from `SHAPE_DISTRIBUTIONS`, the rest from `TYPICAL_GALAXY_VALUES` per `ShapeGroup` (light, flattening, `halo`, dust height, R_V). It is also Task 14's last fallback.
- `sources`: drawn, bent or laid-out values are `invented`, medians are `typical`.

- [x] `the same seed gives the same galaxy`; `every type gives a document the parser accepts` (all of `galaxyTypes.ts`).
- [x] `an elliptical has no disc light and no arms`; `a lenticular's disc keeps all of its light`: summed cells equal the blobs' shares (2%).
- [x] `the drawn size is the galaxy's size`: `draw.radiusKpc` 23 → `radiusKpc` 23, and a bar length in kpc becomes the right share.

### Task 13: One measurement file per tool

**review: yes**
**Files:** `tools/galaxy-dust/@types/GalaxyMeasurements.d.ts` (new), `tools/galaxy-dust/{setPresetWarps,writeGalaxyStructures,writeGalaxyDustGuide,fitReferenceGalaxy}.ts`, `tools/galaxy-dust/{extractGalaxyLight,splitPresetGuide,bakeGuideLineLight,nuclearDust}.py`, `tools/galaxy-dust/fullExtent/buildFullExtentMaps.py`, `tools/galaxy-shapes/measurePresetShapes.ts`, `tools/galaxy-shapes/applyPresetShapes.ts` (deleted), `tools/galaxy-dust/measurementsFromPresets.ts` (new, deleted in Task 15)

```ts
/** `<id>/measured/<tool>.json`. Lengths carry their unit; the assembler makes shares of the radius. */
export type GalaxyMeasurements = { readonly [Name in GalaxyValueName | GalaxyReadoutName]?: { readonly value: unknown; readonly unit?: 'kpc' | 'pc' | 'degrees' | 'radians' | 'share'; readonly source: GalaxySource } };
```

| File | Written by | Values |
| --- | --- | --- |
| `extent.json` | `measureFullExtent` | `radiusKpc` |
| `photoLight.json` | `extractGalaxyLight`, `buildFullExtentMaps`, the photo fit | `maps.old`, `maps.young`, `maps.colour`, `maps.edge`, `disc.light`, `.youngShare`, `.gr` |
| `centre.json` | `splitPresetGuide` → renamed `splitGalaxyCentres.py` | `bulge.*`, `bar.*` |
| `dustMap.json` | `writeGalaxyDustGuide`, `nuclearDust` as a step of it | `maps.dust`, `dust.meanAv` |
| `trace.json` | `writeGalaxyStructures` | `arms` |
| `lineLight.json` | `bakeGuideLineLight` | `maps.lineLight`, `maps.regions`, `disc.lineShare` |
| `warp.json` | `setPresetWarps` → renamed `writeMeasuredWarps.ts` | `disc.warp` |
| `shape.json` | `measurePresetShapes` → renamed `measureGalaxyShapes.ts` | `hubbleType`, `disc.height`, read-outs (`disc.scaleLength`, `arms.pitch`, `arms.count`, `globulars.count`) |

- No tool reads or writes a preset any more. `shape.json` gives up `radiusKpc` and `bulge.radius`/`bar.length` when `centre.json` has them: published ones become read-outs to compare against. `extent.json`'s embedded guides move to the files above.
- `measurementsFromPresets.ts <dir>` writes, once, the files that today exist only inside a preset (`photoLight`, `centre`, `dustMap`, `lineLight`) from its guides, through `galaxyMapsOf`; the bytes carry over unchanged. So no photo has to be processed again. Dust, light and centres keep `measured` and the image's name.
- TypeScript renames with `npm run move-files -- <from> <to>`, for example `npm run move-files -- tools/galaxy-dust/setPresetWarps.ts tools/galaxy-dust/writeMeasuredWarps.ts`; Python ones with `git mv`, and grep the docs for the old name.

- [x] Run `measurementsFromPresets` on a copy of the raw folder: every main galaxy then has the files above, except `lineLight` where today's preset has no H-alpha (`m51`, `ngc5248`, `milky-way`).
- [x] No new test: Task 14's assembler is the reader that fails on a bad file.

### Task 14: The assembler, the only writer of a preset

**review: yes**
**Files:** `tools/galaxy-dust/{assembleGalaxies.ts,utils/assembleGalaxy.ts}` (new), `tools/utils/io/rawDataRegistry.ts`, `package.json` (`galaxy:assemble`), `docs/DATA.md`, `tests/tools/galaxy-dust/utils/assembleGalaxy.test.ts` (new)

```ts
assembleGalaxy(id: string, seed: { name; hubbleType? }, files: Readonly<Record<string, GalaxyMeasurements>>, library): { readonly galaxy: Galaxy; readonly report: readonly string[] }
```
`npm run galaxy:assemble -- [--dir <galaxy-dust>] [id…]` → `<dir>/documents/<id>.json`. A new folder: `presets/` stays as the workbench's input until Task 18 switches.

- Per value: measured, else published, else typical for the type. Missing maps: those `inventGalaxy` lends the type, source `invented`.
- **Refuses**: no name, no type, or two files with one value. **Reports**: every `typical` and `invented` value; "Sc, but its centre measures a bar"; a read-out more than 20% from what the galaxy itself reads.
- Names and types come from the seeds; the owner's Milky Way image gets an entry there.
- `look` is `DEFAULT_GALAXY_LOOK`, written out. The writer runs `parseGalaxyDocument` on its own output.

- [x] `a value measured twice stops the assembly and names both files`.
- [x] `published beats typical, measured beats published`.
- [x] `kpc becomes a share of this galaxy's radius`: height 0.414 kpc at 14.2 kpc → 0.0292.
- [x] `a galaxy without a dust map gets a donor's, marked invented`.
- [x] Assemble all main and photo galaxies on the copy; hand back the report and the count of files.

### Task 15: Convert the owner's own saved presets, once

**Files:** `tools/galaxy-dust/{convertGalaxyPresets.ts (new, deleted in Task 19),measurementsFromPresets.ts (deleted)}`

- Input: preset files that are not a measured galaxy: `milky-way-app.json` and anything the owner exported. Read with today's `parseGalaxyPreset`; Field and Sprites settings go to `look`, the galaxy to `galaxyOfInput`, or to `inventGalaxy` with the preset's own shape values where it has no maps. `r.model` stays the model, so it opens as it was saved.
- `recipe.arms` is the preset's spiral recipe, or `curves` when it had traced arms.
- `*-dust-only.json` and `*-old-disc.json` are not converted: mixed drawing is gone.
- [x] Every converted file passes the parser and opens with the model it was saved in (checked in Task 18). 2026-12-23: the one converted file, `milky-way-app.v6.json`, parses with `look.model` `field`; its old preset had `mapReadDust` false.
- [x] The converter prints which settings it dropped, per file. No test: it runs once and is deleted.

---

## Dispatch D: sliders and adapters

New files only. Nothing calls them until Dispatch E.

### Task 16: The measures table

**Files:** `document/@types/{GalaxyMeasure,GalaxyMeasureName}.d.ts`, `document/data/galaxyMeasures.constants.ts`, `document/utils/{editGalaxy,armPitchOf,armStrengthOf,scaleLengthOf}.ts` (new), `tests/layers/milkyWay/document/data/galaxyMeasures.test.ts` (new)

```ts
export type GalaxyMeasure = {
  readonly unit: 'kpc' | '°' | '%' | 'mag' | '× Milky Way' | 'arms' | 'ratio';
  readonly read: (galaxy: Galaxy) => number | null; // null = nothing there, the row is hidden
  readonly write: ((galaxy: Galaxy, value: number) => Galaxy) | null; // null = shown, not editable
};
editGalaxy(galaxy: Galaxy, name: GalaxyValueName, value): Galaxy // sets the value and its source 'edited', nothing else
```

Names are the ones `SHAPE_DISTRIBUTIONS` already uses, in the units it already has, so the band behind a slider needs no conversion.

| Writable | Shown only |
| --- | --- |
| `radiusKpc`, `disc.height`, `disc.youngShare`, `disc.lineShare`, `disc.gr`, `disc.warp.angle`, `disc.warp.twist`, `bulge.light`, `bulge.radius`, `bulge.flattening`, `bulge.gr`, `bar.light`, `bar.length`, `bar.width`, `bar.height`, `bar.angle`, `bar.gr`, `dust.meanAv`, `dust.height`, `dust.rV` | `disc.scaleLength`, `bulge.lightShare`, `arms.count` (stays shown only), `arms.pitch`, `arms.strength`, `arms.width` (writable in step 7) |

- `radiusKpc` keeps every share, so lengths in kpc grow with it. A write of `bulge.light` from 0 needs shells: `write` is null when the galaxy has none.

- [x] `read(write(g, v)) is v`, for every writable row, on a barred galaxy.
- [x] `a write changes its own value and source and nothing else`: deep-compare the rest, the maps by identity.
- [x] `every distribution has a row`: keys of `SHAPE_DISTRIBUTIONS.Sb` except `globulars.count` are measures, same unit.

### Task 17: Field and Sprites read a document

**Files:** `document/utils/{fieldParamsOf,fieldTuningOf}.ts`, `tests/layers/milkyWay/document/utils/fieldParamsOf.test.ts` (new)

Pulled forward from step 8: with one document in the store, the old generators need their settings from it.

```ts
fieldParamsOf(galaxy: Galaxy, recipe: OldModelRecipe, legacy: Required<GalaxyLegacyParams>): GalaxyParams // every knob stated
fieldTuningOf(look: FieldLook): GalaxyFieldTuning // the six sections; no guide, no donor
```

- `shapeParamOf` and `SHAPE_UNITS` do the unit work; this adapter becomes their only user in Task 19.
- `recipe.arms` `curves` → `shared.tracedCurves: galaxy.arms`; `spiral` → the arm knobs.

- [x] `a preset's knobs come back`: for the ten main presets' `shared` values as fixtures (numbers only), converting to `Galaxy` lengths and back gives each knob within 1e-6.
- [x] `the shipped Milky Way's knobs come back`: from `MILKY_WAY_GALAXY_PARAMS`' own numbers, value for value. Step 8 pins the real document with it.

---

## Dispatch E: switch-over

Runs as 18, 20, 19, 21 and does not wait for the picture generator: maps are made in one place, `mapsForArms`, and swapping bending for generating there changes no caller.
Starts when the shared curve core and document version 6 (curve editor plan, Task 7b) are merged and `documents/` is assembled again with the owner's traced arms.

Found while building A to D, to settle in the task named:
- 18: `armEdit`, the Field-builder fallback in Map and `irregularLayout`'s own young and region maps go. `GalaxyMeasure` has no label or range: the row's label table supplies them. Reset compares by row name, except `disc.warp.*` (one source, `disc.warp`) and `arms.*` (`arms`). Bulge and bar rows are `null` without shells or blobs.
- 18: `scaleLengthOf` decodes both maps on each read and is over 20% off in 57 of 81 galaxies: read it once per map, and show no number it gets wrong.
- 19: `fieldParamsOf` needs a real `hubbleType`, reads `bulge.radius` 0 as full size, and does not mirror the bar's angle or the warp's twist (step 8 must).
- 21: Field draws invented galaxies without a dust map today, chosen in `fieldModelFor`; that choice goes, and until the generator is in, those galaxies need maps from `inventGalaxy`.

### Task 18: The store holds a document, and Map draws it

**review: yes**
**Files:** `tools/galaxy-renderer/src/state/{slices/{documentSlice,viewSlice}.ts (new),slices/uiSlice.ts,createStore.ts,engineBridge.ts,showInventedGalaxy.ts,useInventGalaxy.ts,modelChanges.ts}`, `@types/state/{AppState,LoadedGalaxy,UiState,WorkbenchView}.d.ts`, `src/presets/loadGalaxyPreset.ts` → `openGalaxyDocument.ts`, `src/data/galaxyPresets.ts`, `vite.config.ts` (watch folder), `src/main.tsx`,
`src/ui/{MapModelSection,MapDustGroup,MapCentralGroup,MapColourGroup,ShapeGroup,GalaxySliders,HudPills,StructureOverlay,PresetsSection,PresetPicker,GalaxySection,PerfSection}/`, new `src/ui/{MeasureSlider,GalaxyFacts}/`, `src/engine/createGalaxyEngine.ts`, `@types/engine/GalaxyEngineHandle.d.ts`, `src/structure/*`, the view-link files if they have landed, `bench/page/main.ts`, matching tests; deletes `src/state/{mapDrivesOf,useMapDrives}.ts`, `src/data/{mapShapeKeys,donorArmKeys,centralSliders}.ts`, `field/mapModel/utils/mapLookOf.ts`

```ts
documentOpened(document)      // sets document, view and ui.loaded in ONE action
galaxyEdited(galaxy, step)    // galaxyEdited(GALAXY_MEASURES[name].write(galaxy, value), name)
lookEdited(patch)             // look.map | look.field | look.sprites | look.recipe | look.model
viewEdited(patch)
```

- `ui.loaded` becomes `{ document: GalaxyDocument; info }`: every reset and the "changed" dots compare with it.
- `state.document.galaxy` is a `History<Galaxy>` (curve editor plan, Task 4) and `galaxyEdited(galaxy, step)` pushes to it, `step` being the measure's name, so every shape slider can be undone; `editUndone` and `editRedone` beside it.
  If that plan's first slice has landed, its `armEditSlice`, `engine.getGalaxy`, `useOpenedGalaxy` and `FieldHostTuning.arms` go here, and `StructureEditor` gets its values from the document.
- `engine.setDocument(document)` hands Map its `Galaxy` and look. `galaxyOfInput` is no longer called for the central galaxy.
- The picker lists `data/raw/galaxy-dust/documents/`; `New galaxy` and `Randomize` call the `inventGalaxy` task and open its result; an older reply is dropped.
- `MeasureSlider` takes `{ name: GalaxyMeasureName }`: label, unit, band, value and source dot come from the tables; a row whose `read` is null is not rendered.
- **Temporary** (Task 19): the `galaxy`, `lod`, `fieldTuning` slices stay for Field and Sprites alone. `documentOpened` fills them through `fieldParamsOf` and `fieldTuningOf`; no Map code reads them, and an edit made in Map does not reach Field or Sprites until then.

| Setting today | New home |
| --- | --- |
| `model` | `look.model` |
| `dustSharpen`, `dustWindow`; `fieldDivisor`, `dustDivisor`, `shellsDivisor` | `look.map.sharpen`, `look.map.quality.nearClouds`, `.light`, `.dust`, `.glow` (and Field's own copies in `look.field.quality`) |
| `dustGen.detail`, `.contrast`, `.network`; the resolution sliders | `look.map.dustDetail`, `.dustContrast`, `.network`; `look.map.quality.*Size` |
| `exposure`, `bloom*`, `tonemap`, `colourStrength`, `vignette`, `gammaEncode`, `saturation` | `view.*` |
| `analyticExposure`, other divisors, `hii*`, `starGrain*`, `cutFloor`, `youngDisc*` | `look.field.*` (Task 19); Map takes `FIELD_CALIBRATION` |
| sprite keys, `lodApparent` | `look.sprites.*` (Task 19) |
| debug views, orientation, fade | a `debug` slice (Task 19) |

- [x] `opening B after editing A equals opening B fresh`: whole state, `ui.openSections` apart, for a measured → invented → measured order.
- [x] `one open is one action`: the store notifies once.
- [x] `a reply for an older "New galaxy" click is dropped`.
- [x] `reset puts back only what the row edits`: bulge size edited and disc height edited, reset bulge → height stays edited, the bulge's source is the loaded one.
- [x] `B same` on `documents/` against Task 8's pictures: list what changed and why (typical values, S0 and E now drawn from maps); hand back pairs for the owner. This becomes the new baseline.

Left by 18 for later tasks: `mapDrivesOf` stays for a preset shown as Map with no document (a `?preset=` link, the bench on preset folders), so Task 19 deletes it with that path. `look.map.quality.dustColumnSize` and `lightMapSize` are not wired yet.

### Task 19: Field and Sprites on the document; old formats go

**review: yes** · **Same** for `milky-way-app` as Field and as Sprites
**Files:** `tools/galaxy-renderer/src/state/**`, `src/ui/{FieldModelSection,SpritesModelSection,FieldSection,ArmFieldSection,ArmCloudSection,SpursSection,DustSection,DustCloudSection,HiiSection,IsmMapSection,SpriteRenderSection,GradeSection,FadeSection,DebugViewsSection,ComparePanel,MultiGalaxySection,PresetsSection}/`, `src/matcher/{autoFit,fitPlan}.ts`, `src/state/runCompareFit.ts`, `src/engine/model/createGalaxyModel.ts`, `src/data/*`, tests;
deletes `src/state/slices/{galaxySlice,lodSlice,renderSlice,fieldTuningSlice}.ts`, `src/state/{modelChanges,tuningForModel,usesDonorMaps,usesIrregularLight}.ts`, `src/presets/{migrateGalaxyFieldTuningWire,migrateGalaxyParamsWire,parseGalaxyPreset,serializeGalaxyPreset,presetModel}.ts`, `src/data/{modelRenderKeys,spriteRenderKeys,measuredFieldTuningKeys,typicalGalaxyShape,hubbleStagePatches}.ts`, `src/engine/model/{loadGalaxyDonors,loadGalaxyIrregulars}.ts` (moved beside `inventGalaxy`'s caller), `field/mapModel/utils/galaxyOfInput.ts`, `tools/galaxy-dust/convertGalaxyPresets.ts`

- `AppState` = `document`, `view`, `debug`, `compare`, `extras`, `ui`. The bridge keeps one line per slice and holds no rule about dust or donors.
- Size, thickness, warp, bulge size and bar length are the same `MeasureSlider` rows in all three panels; the other old knobs edit `look.recipe`, `look.field` or `look.sprites`.
- The dust pills edit `look.field.tuning.dust.enabled` and `look.sprites.dustEnabled`; `withoutDustCloud` is applied once, in `fieldTuningOf`.
- "Changed" count and reset are one function over two documents: `documentChanges(loaded, now, model)`, listing paths the model's panel shows.
- The photo fit writes a document: its parameter rows name a measure or a recipe key.
- Copy and paste use `serializeGalaxyDocument` / `parseGalaxyDocument`; a wrong paste shows the parser's message.

- [x] `switching model and back keeps its settings`.
- [x] `a Field edit never touches the galaxy`: every row of the Field panel outside the shared measures leaves `document.galaxy` identical.
- [x] Keep the useful cases of `presets.test.ts` and `engineBridge.test.ts` on the new shapes; delete the migrator cases.
- [x] `grep -rn "galaxy-preset\|mapReadDust\|donorSpiral" src tools tests` finds only `describeGalaxy`-side code step 6 removes; list what is left.

As built: `typicalGalaxyShape.ts` stays (`tools/galaxy-shapes` reads it). The grep still finds `tools/galaxy-dust/fitReferenceGalaxy.ts` writing a `galaxy-preset` that nothing opens, and two tests expecting that format to be refused. Field's arm knobs show only for a galaxy with a spiral recipe; Type and Randomize open an invented galaxy in every model.

### Task 20: The app reads the same document

**review: yes** · **Same** in the app
**Files:** `src/layers/milkyWay/{create,frame}.ts`, `src/layers/milkyWay/@types/MilkyWayRuntime.d.ts`, `field/host/utils/{milkyWayFieldHostTuningFor,milkyWayPresetInverseModel}.ts`, `field/fieldModelAssetRows.ts`, `docs/RENDERER.md`, tests; deletes `field/host/utils/loadMilkyWayPreset.ts`, `field/host/@types/MilkyWayPreset.d.ts`

- `?milkyWayPreset=<url>` (dev only) reads the text and calls `parseGalaxyDocument`: any model, any galaxy. A wrong file logs the parser's message and the shipped galaxy draws.
- The shipped Milky Way still comes from `MILKY_WAY_GALAXY_PARAMS`; it becomes a document in step 8. `settings.milkyWay` does not change here.
- The document's `view.exposure` replaces `exposureGain`. Colour strength stays the film setting's alone.
- A Map document needs no field model asset; its row's request is null, and the disk's gate asks the model row's `drawable`.

- [x] `a Map document builds no field model`: the asset row's request is null.
- [x] `m51.json` and `milky-way.json` in the app match the workbench at the same pose, by eye; the shipped galaxy is the same.

As built: the app ignores `view.exposure`, which is the workbench's tone exposure (one meaning; the gain on the field light is gone).

As built: an invented galaxy takes origin/main's knobs for its type and seed (`withFieldKnobs`). Opened in Field or Sprites its sizes are main's too; opened in Map they stay drawn from the measured spreads.

As built: a Map document keeps its model request (Map's model is built through the same slot and worker), so the gate is unchanged; it builds no *Field* model.

### Task 21: Remove the last Map code from Field

**review: yes** · **Same**
**Files:** `field/data/galaxyFieldStages.constants.ts`, `field/stages/{@types/{FieldState,FieldStageContext,FieldRig,FieldSyncResult}.d.ts,utils/{createFieldState,syncField,fieldStageContext,releaseField}.ts}`, `field/mixture/@types/GalaxyFieldTuning.d.ts`, `field/@types/GalaxyFieldModel.d.ts`, `field/subsystems/createGalaxyFieldModel.ts`, `field/placement/utils/fieldDustBudget.ts`, `field/dustGen/guide/dustLayoutFor.ts`, `field/utils/encodeField.ts`, `field/data/fieldModels.constants.ts`, `field/host/render/encodeFieldComposites.ts`, tests;
deletes `field/stages/utils/{fieldAssetToDraw,geometryWithGuideGrid}.ts`, `field/dustNet/utils/{dustNetRequestOf,dustNetGalaxyOf,isSameDustGalaxy,isSameDustFrame}.ts`, `field/utils/{hasGalaxyMaps,dustLayerFor,fieldModelFor}.ts`, `field/dustGen/utils/dustPcPerUnit.ts`

Every galaxy now has maps, so nothing reaches the mixed paths. **Merge PR #1250 first if it has landed on `main`**; its versions of the shared files win, and this task only deletes from them.

- `GalaxyFieldTuning` loses `dustGen`, `dustAv`, `dustGuide`, `donorMaps`, `donorLight`, `lightGuide`, `centralLight`. Field's table loses the two bake rows and the network branch; `FieldState` loses `dustColumn`, `dustAssets`, `dustWindow`.
- Field's S0, E and irregular layouts stay as they are: they are Field's own look, now with fluid dust.
- [x] `grep -rnE "dustGuide|lightGuide|donorMaps|dustGen\b" src/layers/milkyWay/field/{stages,subsystems,placement,mixture,data}` is empty.
- [x] Run `deletion-audit` and hand back the line count: deleted, added.

As built: `utils/dustLayerFor.ts` stays, cut to Map's case (the shared encode and composite call it). `dustWindow` stays on `FieldState` for the same reason. Map's dust look travels as `mapLook` beside `galaxy`, in place of `dustGen`. `dustLayoutFor`, the disc-layout dispatcher and the Field-shaped mixtures Map fell back to are gone too. Field's row skips a model built for Map's.

---

## What the owner will see change in the workbench

1. **Bulge size only changes size.** A bigger bulge no longer gets brighter, and the disc under it stays put. "Bulge light" is its own slider.
2. **Real units on every shape slider**, with the measured spread behind it, the same rows in all three panels.
3. **Two colour sliders** (bulge, bar) and one for the disc replace "centre warmth".
4. **Gone from Map**: galaxy brightness (use exposure), saturation (use colour strength), dust reddening (use dust greyness).
5. **Arm count, pitch, strength and width are read-outs** from Task 18 until step 7 (its dispatch H, right after Task 18) makes them edit the curves; dragging arms works before that. Invented spirals lose their live arm sliders in between; "New galaxy" still gives new arms.
6. **A drag never shows a half-changed galaxy**: the picture follows in steps. Changing size waits for the dust; bulge, bar, warp, thickness and dust amount are immediate.
7. **Six galaxies get finer clouds** (Task 8), and presets change where a typical value replaces the Milky Way's (Task 18). Each is handed over as a before/after pair.
8. **S0, elliptical and irregular galaxies are drawn from maps** in Map; until now Map drew them partly with Field's light and dust. In Field their dust is the simulated kind again.
9. **The `-dust-only` and `-old-disc` presets disappear**, and pasting a preset from before this work shows a message in place of loading.
10. **The Milky Way image preset** used saturation 1.5, which has no place in the document's look: it is set again with colour strength, and needs the owner's eye.

## Later steps, planned once these have landed

- **6. Invented galaxies, finished.** Needs Tasks 11, 12, 14 and 21. The core moved into Task 12; left are the look of S0, E and irregular in Map judged by eye, the donor file as a packed copy of the documents (so a new measured galaxy is a new donor), and dropping `donorSpiral` and `tracedCurves` from the old generator's inputs.
- **7. Arms you can edit.** Has its own [plan](2026-12-22-galaxy-curve-editor.md). Its pure half (dispatch F) starts after Task 5 and runs beside B, C and D; the first usable slice (G) starts after Task 10 and must be merged before Task 18; the rest (H) follows Task 18.
  Dispatch E then runs as 18, 20 beside H, 19, 21.
- **8. The shipped Milky Way as a document.** Needs Task 9 (the table), 17 (the adapter and its pin) and 20 (the app's loader). `settings.milkyWay.renderer` becomes `look.model`, Sprites becomes the table's third row, and the workbench's own cloud pipelines go. The app must be the same to one step. Then the owner rules on Sprites.
- **9. View links on documents.** Needs Task 11's serializer and 18's `ui.loaded`. A link is `{ preset, contentHash, edits, view }`, `edits` being the difference between two documents. Links made before Task 18 stop working; say so when it lands.
- **10. Clean-up.** Needs all. By then only the invention leftovers of step 6 and dead types remain: every temporary piece in this plan already names its own deleting task.

## Definition of Done

**Exists**
- `Galaxy`, `GalaxyDocument`, `GALAXY_MEASURES`, `parseGalaxyDocument`, `inventGalaxy`, `assembleGalaxy`, `FIELD_MODELS`, `MapSet`, `fieldParamsOf`.
- `npm run galaxy:assemble`; the bench's `same` and `compare`; one measurement file per tool, listed in `docs/DATA.md`.
- `data/raw/galaxy-dust/documents/` for every main and photo galaxy in the effort checkout.

**Can be seen**
- With Map chosen, the timings list and the stage ledger hold no cloud, fluid or orientation work; with Sprites, no field work.
- Edit any slider, load another galaxy, load the first again: it is as measured.
- Drag size on M51: no frame shows dust and light at different sizes.
- Every slider in Map moves only what its row in the spec's table says.
- `?milkyWayPreset=` opens any document in the app with the workbench's picture.
- The shipped Milky Way in the app is unchanged.

**Gone**
- `mapReadDust`, `mapDrivesOf`, both preset migrators, `applyPresetShapes`, `galaxyOfInput`, `convertGalaxyPresets`, `measurementsFromPresets`, seven keys of `GalaxyFieldTuning`.

**Not in scope**
- Editing arms, view-link format, the shipped Milky Way as a document, removing Sprites or Field, the look of S0/E/irregular in Map beyond "drawn from maps", new measurements.

## Done check, 2026-12-23

Branch `galaxy-landing` (`c1670ee24` + `origin/main` `4464b47f2`). "Code" means read in the
source, not watched running.

| Line | Result | Evidence |
| --- | --- | --- |
| Named types and functions exist | pass, but no `MapSet` | All but `MapSet` exist. Task 10 as built superseded it: one stage runner, the committed model is the set. |
| `galaxy:assemble`, `same`, `compare`, one file per tool in `DATA.md` | pass after fix | `DATA.md` listed 8 of 13 files; fixed in `7b56d02d7`. `same` was not run. |
| `documents/` for every main and photo galaxy | pass | 81 measured folders, 81 documents, same names; all 81 parse, all Map. 35 MB, 12.8 MB gzipped. |
| Map does no cloud, fluid or orientation work; Sprites no field work | pass (code) | `MAP_STAGES`, `createGalaxyEngine`, and `frame.test` "does no work for a hidden model". The live ledger was not read; Sprites still times an empty `stars` pass. |
| Edit, load another, load the first | pass | `documentSlice.test`: opening B after edits to A equals opening B fresh. |
| Size drag on M51 never mixes sizes | not verified | Code holds the committed model until the column lands. No frames were stepped. |
| Every Map slider moves only its row | not verified | Only the measures' read/write round trip is tested. No pictures. |
| `?milkyWayPreset=` opens any document | partial | `m51`, `m87`, `c51` look like the workbench by eye, not at the same pose. |
| Shipped Milky Way unchanged | pass for the galaxy, fail for the frame | With the compositor dither removed, the branch differs from `main` by no more than `main` from itself (boot, outside, close). With it, about half of all pixels differ by 1 level, at every pose, Milky Way or not (`c9a549374`). Owner's call: see the landing plan. |
| Gone list | pass after fix | No hits. Two comments still named `migrateGalaxyFieldTuningWire`. `GalaxyFieldTuning` has its seven keys out. |
| Task 10: no write to the drawn set | not applicable | No `mapSetOf` in the as-built design. |
| Task 10: a new quality size rebuilds only its part | fail | `ensureDustMaps` replaces only the resized texture (code), but `MapQuality.dustColumnSize` and `lightMapSize` are read by nothing. |
| Task 10: 60-frame drag and preset switch | not run | |

Also removed: thirteen files nothing imported (`7b56d02d7`).

### Watched in the workbench, same day (`galaxy-landing-2`)

| Line | Result | Evidence |
| --- | --- | --- |
| Size drag on M51 never mixes sizes | pass | Six presses of Radius, 14.2 to 20.2 kpc: every captured frame equals the settled picture of one size, pixel for pixel. Only the first, second and last sizes were shown; the first new one after about 2.5 s on a loaded machine. |
| Every Map slider moves only its row | pass | M51 and NGC 1300, every slider of the panel moved once; all shown values and the document diffed. Only Radius changes other readouts (the kpc and pc ones), because they are shares of it; in the document it changes `radiusKpc` alone. |
| 60-frame drag of an arm point, no frame over 50 ms | fail, on a loaded machine | `08026b823` (draft first), M51, load 32 to 55, 6 runs: 2 to 6 of 330 to 670 frames over 50 ms, worst 84 ms, median 8 ms. Idle never passed 34 ms. Measure again on a quiet machine. |

`dustColumnSize` is gone from `MapQuality`; the 81 documents that still carry it parse.
