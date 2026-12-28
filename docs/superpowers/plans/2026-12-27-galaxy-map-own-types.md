# Map gets its own types

**Goal:** the old galaxy models (Field, Sprites) keep main's types and code. Map (v3) states its own
input, result, state and frame. No picture changes.

**Ruling (owner, 27 Dec 2026):** "ideally, we have this only in the new model, not in the existing
one. so you need to peel apart the types so they are not shared".

**Ground preparation:** done in `b14a36b49` / `fc1dfebf2` / `d9e9350a2`: the arm types are main's
again and drawn arms live in `Galaxy` only.

## Why

One worker, one asset slot, one input type and one result type serve both models today, so each
carries empty slots for the other: `galaxy?: Galaxy | null`, `mapLook?`, `generated?`, `lightMap: null`,
`mapDust: null`, `brightness: []`. Both syncs also have to recognise and drop a result built for the
other one (`current?.input.model === 'map' ? null : current`). Two slots make those states
impossible.

## Contract

```ts
// mapModel/@types/MapModelInput.d.ts
export type MapModelInput = {
  readonly galaxy: Galaxy;
  readonly look: MapLook;
  /** Light generated from the galaxy's arms, added by the slot; null for stored maps. */
  readonly generated: GeneratedMaps | null;
};

// mapModel/@types/MapModel.d.ts: today's Map half of GalaxyFieldModel, nothing of Field's
export type MapModel = {
  readonly lightMap: GalaxyLightMap | null;
  readonly brightness: readonly MapBrightnessPart[];
  readonly dust: MapDustInputs;
  readonly dustNumbers: MapDustNumbers;
  readonly extinctionRgb: Vec3; // from galaxy.dust.rV
  readonly halo: { readonly packed: Float32Array; readonly counts: FieldSliceCounts };
  readonly knots: { readonly packed: Float32Array; readonly segments: readonly HiiSegment[] };
};

// host/@types: one place narrows the union, by `model`
export type GalaxyHostTuning = FieldHostTuning | MapHostTuning;
export type MapHostTuning = {
  readonly model: 'map';
  readonly galaxy: Galaxy;
  readonly look: MapLook;
  readonly render: /* only the lanes Map reads */;
};
```

`FieldHostTuning`, `GalaxyFieldMixtureInput`, `GalaxyFieldModel`, `FieldModelAsset`, `FieldState`,
`FieldStageContext` and `FieldFrameEncodeArgs` equal main's. The one allowed addition is a literal
`model: 'field'` on `FieldHostTuning`, if narrowing needs it.

Map reads its radius and warp from `Galaxy`, never from a `GalaxyDescription`.

## Tasks

- [x] **1. Map's model has its own input, result, worker task and slot.** `review: yes`
      Files: `field/mapModel/**`, `field/subsystems/createFieldModelWorker.ts`,
      `field/model/utils/{createFieldModelSlot,reuseEqualInput}.ts`, `field/tasks/`,
      `src/compositions/{appTasks,appPinnedTasks}.ts`, `field/@types/GalaxyFieldModel.d.ts`,
      `field/mixture/@types/GalaxyFieldMixtureInput.d.ts`, `field/subsystems/createGalaxyFieldModel.ts`,
      `field/stages/utils/fieldMixtureInputOf.ts`, `field/host/utils/createGalaxyFieldHost.ts`,
      `field/fieldModelAssetRows.ts`. The changed-outputs-only reply is one generic function that both
      tasks call; Field's slot, input and model go back to main's text. `generate` (light from drawn arms) belongs to
      Map's slot. The new task keeps state, so it is pinned.
- [x] **2. The host tuning is a union.** Files: `field/host/@types/{FieldHostTuning,FieldPlannerValue}.d.ts`,
      `field/host/utils/milkyWayFieldHostTuningFor.ts`, `document/utils/fieldHostTuningOfDocument.ts`,
      `field/data/fieldModels.constants.ts`, `milkyWay/{frame,create}.ts`, `tools/galaxy-renderer/src/engine/`.
      The shipped Milky Way's tuning is main's code. The dev preset and the film's colour strength reach
      Map's tuning only.
- [x] **3. Map's state and frame are its own.** `review: yes` Files: `field/stages/**`, `field/utils/encodeField.ts`,
      `field/render/**`, `field/host/render/encodeFieldComposites.ts`, `field/mapModel/**`. What Map drew last,
      its stage ledger and its dust window live in `MapState`; `syncField`, `encodeField` and
      `encodeFieldFrame` go back to main's text and Map's row calls its own sync, encode and composite,
      which use the same low-level draws. **Stop rule:** if this adds more than 150 lines net, or needs the
      frame's pass order written twice, don't: keep one frame encoder with one optional Map argument, and
      say so in the report.
- [x] **4. What is left in shared code is listed** in `field/README.md`, three lines at most: the shader's
      `MAP_LANES` override, `colourStrength`, and whatever task 3 kept.

## Done when

- [x] `git diff` against main over the files both have: nothing about Map in the types named above.
- [x] No `input.model === 'map'` test on a committed model anywhere.
- [x] Map: m51, m74, m104 and an invented Sb equal the pictures before within the same-page noise (0 pixels so far). A difference from rounding (radius no longer goes through a slider value) is at most 1 level, and is reported.
- [x] Field in the app: the default Milky Way equals main's, from two poses. The only difference is the dither: 1 level at most (one pixel at 2).
- [x] Workbench: Map → Field → Sprites → Map keeps drawing; an arm edit redraws; an invented galaxy lands.
- [x] Tests, types and lint pass. Net line count: +71, over the zero aimed for; the types split cost more wiring than it removed.
