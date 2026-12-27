# Galaxy structure model: one set of curves for every tier

Parent: [dust fidelity](2026-12-22-galaxy-dust-fidelity-design.md), task E1. Design only.

**Model:** a galaxy's arms, spurs, branches and bar lanes are one list of node curves. Spiral
parameters become one producer of it, an image trace the other. Consumers never see which.

## Inventory

`F` = `src/layers/milkyWay/field`, `S` = `src/services/gpu/shaders/milkyWay`,
`G` = `src/services/engine/galaxyGenerator`. All field rows are v2 and run in the app and the tool.

| Where (file:line) | Reads | Runs |
| --- | --- | --- |
| **Producers** | | |
| `G/shared/describeGalaxy.ts:166,193,228,267` | makes `arms[]`, `armStartRadius`, ramp/full radii, wave, clump, bar | CPU v1+v2 |
| `F/arms/utils/buildArmSpurs.ts`, `deriveArmSpurs.ts` | parent record, spur tuning; returns arm-shaped records | CPU, called 3 times |
| **Ridge vocabulary** | `armRidge{Angle,CurvePoint,FrameAt}`, `armFadeEnvelope`, `armCrossSigma`, `armExcessSurfaceShape`, `sampleArmRidgeNodes` | CPU |
| `S/field/armRidge.wesl` | the same, mirrored; also holds the warp functions | GPU |
| **Stellar consumers** | | |
| `F/mixture/utils/galaxyFieldMixture.ts:629,673` | ridge chain: arms, age, contrast, widthScale | CPU |
| same `:771` | bar spheroid: `barLength`, `barTiltRad` | CPU |
| `F/armClouds/utils/deriveArmCloudCount.ts:56`, `spurFootprintIntegral.ts:20`, `tiltReferenceRadius.ts:17` | span, fade, width | CPU |
| `F/placement/render/dispatch/dispatchPlaceArmCloud.ts:68-97`, `S/ismMap/placeArmCloud.wesl:176` | 8-arm record table, age weight | GPU |
| `…/dispatchPlaceSpurCloud.ts:58-67`, `S/ismMap/placeArmSpurCloud.wesl:162` | spur record table | GPU |
| `S/ismMap/clusteredDiscPlacement.wesl:356` | arm frame and envelope | GPU |
| `F/starFormation/utils/youngStarChain.ts:103` | arms and spurs, clump, fade | CPU |
| **Dust forcing and star formation** | | |
| `F/ismMap/utils/buildGalaxyIsmMapArmForcing.ts:82` | arms and spurs, `gasWeight`; texture read at `S/ismMap/ismMapFluidVelocity.wesl:120` | CPU to GPU |
| `F/ismMap/utils/ismMapGridRadius.ts:19` | `armStartRadius`, max `fadeRadius` | CPU |
| `F/ismMap/utils/buildGalaxyIsmMapFluidEvents.ts:82` | forcing field | CPU |
| `F/starFormation/utils/buildHiiShellsAndYoungWithSegments.ts:223` | HII from fluid events (app default) | CPU |
| `F/starFormation/utils/sfEventCatalog.ts:39` | arms only; HII centres only with `generator: 'none'` | CPU |
| `F/dust/utils/buildDustBubblePlacements.ts:34`, `buildHiiCavityPlacements.ts:36` | the catalog | CPU, tool overlay |
| `F/starFormation/utils/buildDigVeil.ts:79` | arm proximity, age weight | CPU (extras) |
| `F/dustCdf/utils/buildDigArmEnvelopeTable.ts:20`, `S/ismMap/ismMapDustCdfScan.wesl:42` | per (ring, arm) table | GPU |
| `F/data/galaxyFieldStages.constants.ts:66,137` | forcing upload, `arms.length` | wiring |
| **v1** | | |
| `G/v1/generationUniformValues.ts:69-130` | `arms[]` as `armTable`, arm radii, wave, clump, width, bar | CPU |
| `S/sprites/generate.wesl:532,660,1268` | bar stars, `armStarSample` (stars and dust), bar dust lanes | GPU; app behind `renderer: 'v1'`, tool sprites |
| **Tool** | | |
| `tools/galaxy-renderer/src/engine/model/createGalaxyModel.ts:227-312` | bubbles, `arms.widthScale` key | CPU |
| `ui/{ArmFieldSection,ArmCloudSection,SpursSection}`, `presets/migrateGalaxyFieldTuningWire.ts` | `fieldTuning.arms` | UI |

No v2 bar lanes exist.

## Model

Types one per file: the curve types in the Milky Way Layer's `field/structure/@types/`, the ones
shared with core or the tool (the sources, `GalaxySpiralPattern`, the traced curve) in
`src/@types/galaxy/`. Lengths are disc-plane units, 1 = `outerRadius`;
angles are radians, `point = r·(cos θ, ·, sin θ)` before warp. `sampleGalaxyCurve` is the one
place those lengths become model units.

```ts
export type GalaxyStructureNode = {
  readonly angle: number;      // unwrapped along the curve
  readonly radius: number;     // may rise or fall
  readonly width: number;      // FWHM across
  readonly contrast: number;   // stellar crest over local disc mean, minus 1
  readonly gas: number;        // 0..1 gas and star-formation gathering; 0 at loose ends
  readonly clump: number;      // along-curve brightness multiplier, 1 = none
  readonly starOffset: number; // stellar crest minus gas crest, across the curve
  readonly measure: number;    // cumulative placement weight, 0..1
};

export type GalaxyStructureCurve = {
  readonly kind: 'arm' | 'spur' | 'filament' | 'barLane';
  readonly parent: number | null; // any curve may branch; node 0 lies on the parent
  readonly significance: number;
  readonly age: number;           // 0 young gas, 1 old stellar
  readonly nodes: readonly GalaxyStructureNode[];
};

export type GalaxyStructure = {
  readonly curves: readonly GalaxyStructureCurve[];
  readonly rMin: number; // inner and outer extent, sizes the ISM grid
  readonly rMax: number;
};

export type GalaxyStructureSource =
  | { readonly kind: 'spiral'; readonly pattern: GalaxySpiralPattern }
  | { readonly kind: 'traced'; readonly curves: readonly GalaxyTracedCurve[] };
```

The curve is the gas crest (what a dust map measures); stars sit at `starOffset`. Spiral
galaxies keep offset 0 until step 9.

The tracer's contract does not grow. It returns `GalaxyTracedCurve` (kind `arm`, `spur` or
`filament`, `parent`, `significance`) with `angle`, `radius`, `width` and `contrast` per
`GalaxyTracedNode`. `structureFromTrace` derives the rest: `age` 0, `gas` from significance with
tapered ends, `clump` 1, `starOffset` 0, `measure` by arc length.

- `GalaxyDescription.structureSource` replaces `arms`, `numArms`, `armStartRadius`,
  `armInnerRampW`, `armFullRadius`, `armWidthFactor`, `waveAmount`, `clumpAmount`.
- `GalaxySpiralPattern` is those fields plus the old arm record. It is producer input, and v1's.
- Until the consumers read curves (steps 3-5) the description's field is typed to the spiral
  kind alone; loading a trace widens it to `GalaxyStructureSource`.
- `buildGalaxyStructure(description, armTuning)` is a table on `source.kind`, memoised once in
  `createGalaxyFieldModel` and handed to every consumer.
- Start, stop, fade, meander, wave and spur spacing are all resolved inside the producer.

**Tuning is producer input.** Width, contrast and spur knobs are applied while building; no
consumer reads them again.

| Value | Spiral producer | Traced producer |
| --- | --- | --- |
| `width` | Reid law × `widthScale` | measured × `widthScale` |
| `contrast` at radius r | `(K−1)·ageFactor·exp((r−rFull)/h·(1 − 1/excessScaleRatio))` | measured × `(K−1)/(K_default−1)` |
| `gas` | fade envelope (spurs × `gasWeight`) | from significance, tapered |

The contrast expression folds `armExcessSurfaceShape` into the node, so one flux law remains:
`λ = contrast · Σdisc(r) · √2π · σ`. `h` is the disc light scale length, `K` is `contrast`.

### Evaluation

```ts
sampleGalaxyCurve(curve, t): GalaxyCurveSample  // t in node index; linear in every lane
galaxyCurveFrame(curve, t, warp): { point, along, across, pole } // warp applied here only
measureToT(curve, u): number                    // inverse of `measure`, for placement
```

`σ = width / 2.3548`. Consumer-side laws stay where they are (age weight, survival from `clump`).

### Tiers

| Consumer | Reads |
| --- | --- |
| Fluid forcing, events, fluid HII | raster R: `min(1, Σ gas·gauss)` |
| DIG (CPU and GPU) | raster G: `min(1, Σ gas·ageWeight·gauss)`, arms only |
| Ridge chain | nodes of arms: `contrast`, `gas·clump·survival` |
| Young stars | nodes of all curves |
| Arm and spur clouds, then one curve cloud | curve buffer |
| Map-read dust layer | column map only |

HII sits on lanes because events are drawn from the raster, so it also works over a measured map.

### GPU

- **Raster**: `rg32float`, 1536 × 512 log-polar, CPU-built, replaces the `r32float` forcing
  texture. 6 MiB.
- **Curve buffer**: two read-only storage buffers, layout from `curveSample.wesl` reflection.

| `GalaxyCurveNode`, 32 B | offset | `GalaxyCurveHeader`, 32 B | offset |
| --- | --- | --- | --- |
| `angle: f32` | 0 | `firstNode: u32` | 0 |
| `radius: f32` | 4 | `nodeCount: u32` | 4 |
| `width: f32` | 8 | `kind: u32` | 8 |
| `contrast: f32` | 12 | `parent: i32` (−1 none) | 12 |
| `gas: f32` | 16 | `age: f32` | 16 |
| `clump: f32` | 20 | `significance: f32` | 20 |
| `starOffset: f32` | 24 | `pickCdf: f32` | 24 |
| `measure: f32` | 28 | `_pad: f32` | 28 |

Capacity: 256 curves (8 KiB), 16384 nodes (512 KiB). Spiral arms use 128 nodes, spurs 16.
`measure` lets the spiral producer keep today's log-radius sampling and a trace use arc length,
with one shader path. `pickCdf` is the age-weighted cumulative share used to pick a curve.

## Deleted

- `S/field/armRidge.wesl` (warp functions move to `discWarp.wesl`).
- `F/arms/utils/` ridge, fade, width, excess, node-walk and spur files (spiral maths moves into the producer).
- `GalaxyFieldArmRecord`, `GalaxyArmRidgeNode`, `ArmRidgeFrame`, `ArmCloudArmRecord`, `SpurRecord`.
- `buildDigArmEnvelopeTable`, its layout, `armEnvelopeBuf`, `CDF_MAX_ARM_COUNT`.
- `tiltReferenceRadius` (is `rMax`), `spurFootprintIntegral`, `armReaches`, `armEventCenter`.
- At step 8: the spur cloud tier (shader, pipeline, dispatch, layout, readback, tuning share/size/elongation).
- In step 4: `sfEventCatalog`, bubble and HII-cavity placements, bubble overlay, the `generator: 'none'` HII path, `sfActivity`.

**v1** stays; removing it is the owner's decision. It needs only `GalaxySpiralPattern` (its
`armTable` inputs) and the bar fields, draws no arms for a trace and is not ported to curves.

## Migration

Suite green after each. MW: **same** = identical, **≈** = float tolerance, **changes** = owner's eye.

| # | Step | Files | MW |
| --- | --- | --- | --- |
| 1 | `structureSource` replaces the spiral fields; consumers read the pattern from it | `GalaxyDescription.d.ts`, new `GalaxyStructureSource.d.ts`, `GalaxySpiralPattern.d.ts`, `describeGalaxy.ts`, `generationUniformValues.ts`, every reader in the inventory | same |
| 2 | Curve types, spiral producer, sampler. Tests compare samples against today's ridge functions | new `@types/galaxy/GalaxyStructure*.d.ts`, `F/structure/utils/{buildGalaxyStructure,structureFromSpiralPattern,sampleGalaxyCurve,galaxyCurveFrame,measureToT}.ts`, `createGalaxyFieldModel.ts` | same |
| 3 | Raster replaces forcing and DIG table (azimuthal-arc distance, as now). After #1250 | new `F/structure/utils/rasterizeGalaxyStructure.ts`; delete the two builders; `buildDigVeil.ts`, `ismMapGridRadius.ts`, fluid events, forcing texture and layout, `ismMapFluidVelocity.wesl`, `ismMapDustCdfScan.wesl`, CDF uniforms and dispatch, stage rows | ≈ |
| 4 | CPU consumers read curves | `galaxyFieldMixture.ts`, `youngStarChain.ts`, `deriveArmCloudCount.ts`, `deriveArmSpurCloudCount.ts`, delete `sfEventCatalog.ts`, the dust placements and bubble overlays | ≈ |
| 5 | GPU consumers read the curve buffer; delete the ridge vocabulary, add sampler parity | new `F/structure/utils/packGalaxyStructure.ts`, `S/field/{curveSample,discWarp}.wesl`; `placeArmCloud`, `placeArmSpurCloud`, `clusteredDiscPlacement` `.wesl`, their dispatches and uniforms | ≈ |
| 6 | Perpendicular-distance raster (needed for hooks and rings) | `rasterizeGalaxyStructure.ts` | changes |
| 7 | Traced producer and loading a trace (feeds D1, D2) | new `F/structure/utils/structureFromTrace.ts`, D2's compare state | same |
| 8 | One curve cloud; spurs carry their own contrast | cloud shaders and dispatch, mixture budget, `GalaxyArmSpurTuning`, `SpursSection`, preset migration | changes |
| 9 | Bar-lane curves, non-zero `starOffset` | spiral and traced producers | changes |

## Ground preparation

Each its own commit before the feature; separate PR or not is the owner's ask.

1. Move warp functions out of `armRidge.wesl` into `discWarp.wesl` (no behaviour change).
2. Step 1: put the spiral description behind `structureSource`, so a second source is a table row.
3. Let PR #1250 land first; step 3 is the only one that touches its files.

## Risks

| Risk | Handling |
| --- | --- |
| Tiny raster differences move individual fluid events and HII regions | Compare raster max error and counts, then shots; accept ≈, not bit identity |
| Traced contrast is dust contrast, not stellar | Keep stellar arms from a trace behind the strength gain; calibrate on database galaxies |
| Linear node interpolation smooths high-frequency wave | 128 nodes per arm; sampler test bounds position error |
| 8-arm budgets (mixture slots, cloud counts) with hundreds of traced curves | Ridge chain takes `kind: 'arm'` by significance within budget; raster and cloud take all |
| CPU raster cost with many curves | Splat per segment over its footprint; measure in the field-model worker |

## Rulings

1. v1 stays for now; removing it is the owner's decision. It keeps reading `GalaxySpiralPattern`.
2. The SF event catalog path and bubble overlays go, in step 4.
3. The curve is the gas crest; stars sit at `starOffset`.
