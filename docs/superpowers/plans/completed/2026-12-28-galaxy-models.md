# Galaxy models on equal footing (#1300, reworked)

**Rulings (owner, 28 Dec 2026):** "we should have all three models on equal footing, with the same structure
and way to call and draw them"; after comparing one Layer per model, three parts as in Unity and Unreal, and the
code Field and Map share: "Build it, with the new folders". Supersedes row 1 of `2026-12-28-galaxy-landing-prep.md`.

**Ground preparation:** this plan is it. Map (PR 4) is what grows on it. Nothing visible changes.

## The shape

The Milky Way stays one Layer: position, label, card, clicks, settings, fade. *How* it is drawn is a model inside it.

```ts
/** One way to draw a galaxy: its pipelines, made once, and one galaxy's state. */
type GalaxyModel<Tuning> = {
  /** Once a frame while this model is on: build what is missing, and say what to draw. */
  sync(tuning: Tuning, eye: Readonly<Vec3>): GalaxyModelSync;
  /** The off edge: let go of what one galaxy holds. A second call does nothing. */
  release(): void;
  destroy(): void;
};
type GalaxyModelSync = {
  /** A compile, bake or build is still running. */
  readonly pending: boolean;
  /** Null: nothing to draw yet. */
  readonly frame: GalaxyFrame | null;
};
/** What one frame draws, in every view. The encode and the composite read this one value. */
type GalaxyFrame = {
  /** Fills the model's own targets; clears them itself. */
  encode(encoder: GPUCommandEncoder, view: GalaxyView): void;
  /** Adds them to the picture. `add` is the caller's way to composite one target. */
  composite(pass: GPURenderPassEncoder, view: GalaxyView, add: (target: GPUTextureView) => void): void;
};
```

- `GalaxyView` is one view of the galaxy, stated by the caller and the same type for every model: the camera in the
  galaxy's own frame (today's `FieldView`), the view-projection and galaxy matrix, pixels per radian, canvas size,
  fade, a lookup of the model's own targets by id, and the timestamp claim. No Field words in it. What only one model
  reads (Field's exposure, Sprites' star knobs) is part of that model's `Tuning`.
- A model keeps two things apart inside: what exists once (renderers, pipelines) and what one galaxy has (textures,
  buffers, committed build). Field: `FieldRig` / `FieldState`. Sprites: `cloudRenderer` / `MilkyWayCloudGeneration`.
- The caller never asks "may I draw?": no frame, nothing to call.
- `GalaxyFieldHost`, `FieldModelRow`, `FIELD_MODEL_ROW`, `FieldModelSync` and `MilkyWayParts` go.

## Folders

```
src/layers/milkyWay/
  models/@types/       GalaxyModel, GalaxyModelSync, GalaxyFrame, GalaxyView, GalaxyModelName ('sprites' | 'field')
  models/passes|computes|utils/   the one encode row, the one composite row, what both models share to be driven
  models/build/        how a model rebuilds: stage runner, model worker, reuseEqualInput
  models/sprites/      today's cloud/
  models/field/        today's field/, minus what moves out
  splats/              drawing tools any model may use: soft 3D blobs, dust between depth slices, view header, noise
  picking/ card/ selection/ state/ tuning/ sources/   as they are
```

Import rule, with a test (`tests/conventions/galaxyModelBoundary.test.ts`): `splats/` and `models/build/` import
nothing from `models/<name>/`; no model imports another model. Only `create.ts`, `layer.ts` and the workbench name a model.

Shaders stay under `src/services/gpu/shaders/milkyWay/` and are not moved here (`src/layers/README.md`).

## Tasks

### Phase 1: move, change nothing

- [x] **1. Moves.** With `npm run move-files -- <from> <to>` (`--dry` first), tests along: `cloud/` to
  `models/sprites/`, `field/` to `models/field/`, then out of `models/field/` to `splats/` and `models/build/`.
  `shared-with-map.txt` lists what Map runs of Field's code: a file goes to `splats/` when it is on that list, is a
  drawing tool, and needs nothing from `models/field/`. Not tools: `armClouds`, `arms`, `galaxyFieldMixture`,
  `ismMap`, `placement`, default tunings. One commit holding only moves and import paths, so git shows renames.
  Paths in docs, `.wesl` comments, `.astro` and strings follow in the same commit.
- [x] **2. Files that mix two things.** `DEFAULT_GALAXY_FIELD_TUNING` leaves `galaxyFieldMixture.ts` for its own
  `data/` file. Names that would lie after the move change with `npm run refactor`: `runFieldStages` to `runStages`,
  `FieldStage` to `BuildStage`, `FieldStageLedger` to `BuildLedger`, `sameFieldKey` to `sameKey`, `FieldModelReply` to
  `ModelReply`, `uploadFieldComps` to `uploadSplats`. Draw functions in `splats/` are typed on what they read, not on
  Field's whole renderer. The boundary test lands here.

### Phase 2: the shape

- [x] **3. Types** as above, `review: yes`.
- [x] **4. `createFieldModel`** in place of the host and row; the workbench's engine uses it too. What only the
  workbench reads (seeding view, orientation readback) stays reachable on Field's own object, not on `GalaxyModel`.
- [x] **5. `createSpritesModel`.** `encode`: the stars into `mw-aggregate`. `composite`: `add` that target, then the
  dust, at full size. `sync`: today's reconcile. `release` frees the buffers, new for Sprites: they regenerate on return.
- [x] **6. The Layer calls the active model.** One planner (sync the active one, release the others; its value is the
  frame), one compute `milky-way-encode`, one pass `milky-way` (composite, plus the pick it has today).
  `FRAME_ORDER` loses `mw-aggregate`, `milky-way-upsample` and `milky-way-field`; the composite keeps the place of
  `milky-way-upsample` and samples the extinction row. Each model states its own target rows, allocated while it is on.
  `isMilkyWayCloudLive` and `milkyWayFieldAlpha` become one gate. Comments in `frameSections.ts` and names in timing
  titles, perf scenarios and tests follow.
- [x] **7. Loading.** Only Field has a CPU build to load. The disc's fade-in waits for the active model: with Sprites
  on it opens at once, without a request that says "nothing". Switching Field, Sprites, Field loads Field again (the
  test from the first version of #1300 stays, on the new shape). No change to the Layer contract; if this cannot be done
  without one, stop and report. Done, except that the request stays: the fade's gate waits for the slot, and dropping
  it needs a Layer contract change.
- [x] **8. Docs.** `docs/RENDERER.md`, `layer.ts` header, `models/README.md` (max 40 lines: the shape, how to add a
  model), a short ADR: one Layer with models inside, why not a Layer per model (the workbench runs no Layers; one Milky
  Way; a Layer is made once at boot, a model can be made per galaxy), and that shared passes for many galaxies are a
  later change inside a model.

## Definition of Done

- App: Field from outside and edge-on, Sprites from outside and edge-on, in both extinction states; workbench: Field and
  Sprites from above and the side: identical to main, pixel by pixel. Field, Sprites, Field in one session: identical.
- Clicking the disc works with either model, and with its passes toggled off.
- GPU time of the Milky Way's own rows as on main (`perf` skill).
- A grep for a branch on the model's name finds one: where the active model is picked.
- **Not here:** the workbench's own Sprites drawing (own PR), Map, the settings' `'v1' | 'v2'` values, shader folders,
  shared passes for many galaxies.
