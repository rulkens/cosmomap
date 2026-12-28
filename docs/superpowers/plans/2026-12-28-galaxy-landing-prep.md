# Landing the Map model: preparation, then 8 PRs

Supersedes `2026-12-23-galaxy-landing.md` for what is left.

**Rulings (owner, 28 Dec 2026):** "8 PRs as proposed"; Map in the download: "Load on demand". Earlier:
code only tools use does not belong in `src/`.

**Ground preparation:** this plan is it. The picture stays the same throughout.

## The PRs, cut from main in this order

| # | PR | Visible |
| --- | --- | --- |
| 1 | Field makes room for a second model (existing files only) | nothing |
| 2 | Maps from arms: painter, light guides, dust patches, dust network | nothing |
| 3 | The model's numbers: document and map files, light, dust, colours, bakes | nothing |
| 4 | Map is drawn: layers, stars, join with the app | dev link `?milkyWayPreset=` |
| 5 | The workbench | the new workbench |
| 6 | Edit structure in the workbench | drawing arms |
| 7 | Invented galaxies | the Invent buttons |
| 8 | Offline tools, seeds, notes; settled file by file after 7 | nothing |

Checks for every PR: types, lint, full tests, CI. PRs 1 and 4: Field and Sprites equal to main pixel by
pixel at fixed views, and their GPU time. PRs 4 to 7: Map equal to the galaxy branch at the same views,
and the owner's eye.

The workbench's move to sagas is its own PR (`docs/backlog/2026-12-28-galaxy-bench-sagas.md`), not part
of this preparation.

## Task A. Tool-only code leaves `src/`

- [x] **A1. Invention** (59 files, +2,700): `inventGalaxy` and all it alone uses, to
  `tools/galaxy-invent/`, used by the workbench, galaxy-dust, galaxy-editor and galaxy-shapes.
  `APP_TASK_REGISTRY` loses its `inventGalaxy` row. How the workbench then runs it is decided by its
  measured time: under about 50 ms for the slowest type, a direct call.
- [x] **A2. Editing and writing documents** (31 files, +850): what only tools use, to
  `tools/galaxy-document/` when more than one tool uses it, else into that tool. Reading a document
  stays in `src/`: the app reads one.
- [x] **A3. Small leftovers**, each its own check, in one deletion commit: the `sliceLight` duplicate
  (`lightMapLayer/fragment.wesl` and `liftedShares` in `lightMapRead.wesl`), the unread `fieldExtras`
  getter in `createGalaxyModel.ts`, `ismMapRingIndexForRadius`, `moveCurvePoint.ts`, unread
  `cavityScale`, unused `CollapsibleSection inactive` and `SliderGroup`, `dustSharpen/io.wesl`, and the
  comments naming `migrateGalaxyFieldTuningWire`.
  Left: `dustSharpen/io.wesl` (`shaderFolderShape` requires it), `moveCurvePoint.ts` (three tests are
  built on it), `ismMapRingIndexForRadius` and `cavityScale` (main has them too).

**Test:** `tests/conventions/` gains nothing; the proof is that no file under `src/layers/milkyWay`
added by this branch is reached only from `tools/` or tests. The implementer reports the check.

## Task B. Map loads on demand

- [x] The app fetches Map's code only when a galaxy document is opened; the workbench has it at once.

Today `FIELD_MODELS` and `createGalaxyFieldHost` import both models. Shape:

```ts
// One module that states everything Map brings to a host: its row, state and patch generator.
createGalaxyFieldHost(device, formats, onLanded, onModel, map: MapPart | null): GalaxyFieldHost;
fieldModelRowOf(host, tuning); // the row comes from the host, which may hold no Map
```

`create.ts` already awaits the document, so it can `await import()` that module beside it: no "still
loading" state in the frame loop. The workbench imports it statically.

**Done when** the app's main chunk is back within 10 kB (gzip) of main's 318 kB, measured with
`vite build` on both, Field draws the same pixels, and `?milkyWayPreset=` still works.
