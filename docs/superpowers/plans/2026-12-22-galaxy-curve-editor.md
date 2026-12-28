# Galaxy curve editor plan

**Goal:** in the galaxy bench, drag the arms, spurs, bar and bulge of any galaxy, measured or invented, and the light and dust follow. Step 7 of the
[architecture spec](../specs/2026-12-22-galaxy-model-architecture-design.md). "Task A7" below means Task 7 of the [architecture plan](2026-12-22-galaxy-model-architecture.md).

**Owner's rulings:** arm sliders edit the curves directly. Number of arms = the arms of another galaxy that has that many. While dragging, the line moves at
once and the picture follows in steps. A galaxy's pictures are to be **generated from the drawn arms**, for real galaxies too: bending them is only
what we have until the generator is wired in at `mapsForArms`. Everything lands on `worktree-galaxy-dust-map-fidelity`.

## When each part can start

| Dispatch | Tasks | Needs | Runs beside | You can then |
| --- | --- | --- | --- | --- |
| **F. Curves as functions** (Opus) | 1 to 4 | A4, A5 | B, C, D | nothing to see yet; no shared file but the three types of Task 1 |
| **G. First usable slice** (Opus) | 5 to 7 | F, and B merged (A6, A7, A10) | C, D | drag, widen, copy and delete arms and spurs, with undo |
| **H. The rest** (Opus) | 8 to 11 | G, C, D, and A18 | A20 | bar and bulge handles, arm sliders, arm count, tracing |
| **I. Links** (Sonnet) | 12 | H, A19 and step 9 | none | share an edited galaxy |

- **Why not before B.** Until A6 and A7, Map's light and dust read the old guides, not a `Galaxy`; bending those was the prototype's `bendGuides` and would be thrown away.
  Until A10, a drag would show new light on old dust.
- **What G throws away:** one small slice, one engine setter and one hook, about 60 lines, marked **temporary** in Task 6 and deleted by A18. Without them the first drag waits for C, D and A18.

### Clashes

| Files | Also wanted by | Rule |
| --- | --- | --- |
| `src/@types/galaxy/{Galaxy,GalaxyMaps}.d.ts`, `mapModel/utils/galaxyOfInput.ts` (Task 1) | C (A11, A12, A14 make arms) | merge Task 1 on its own, before C starts A11; if A is still running, give it Task 1 |
| `src/services/taskPool/taskRegistry.ts` (Task 5) | C adds a row | keep both rows |
| `mapModel/` (Task 5) | B | G starts after B is merged |
| `createGalaxyEngine.ts`, `GalaxyEngineHandle.d.ts`, `StructureOverlay/`, `StructureSection/`, `src/structure/`, `AppState.d.ts`, `createStore.ts` (Tasks 6, 7) | A18 | merge G before A18 starts |
| `document/data/galaxyMeasures.constants.ts` (Task 9) | D | H starts after D is merged |
| `documentSlice.ts`, `MapModelSection/`, `ShapeGroup/` (Tasks 8 to 11) | A19 | order E as A18, then H beside A20, then A19 and A21 |

## Rules for every task

The architecture plan's "Rules for every task" hold, held-out galaxies and the owner's `dust-ngc1300.json` included. In this plan a **neutral edit** (curves equal by value)
must hand back the same maps object, so `B same` stays at zero for every galaxy nobody edited.

## What comes from the prototypes

Read with `git show`: editor `4408ba3ec` (branch `galaxy-structure-editor`), bending `bde559eac`. Do not merge or cherry-pick either.

| Piece | Verdict |
| --- | --- |
| `curveWarpBetween`, `commonTurn`, `warpRings` | **keep**, with five changes (Task 3) |
| `discPointAt`, `nodeAt`, `removeCurve`, wide unseen strokes for picking, pointer capture, key handling, toolbar | **keep** |
| `resampleCurve` and pairing curves by even length | **drop**: a local drag changes the length, so everything outside it slid along the arm. Nodes pair by index instead |
| `withNode`, adding and deleting nodes, one handle per node | **drop**: a trace has 40 to 160 nodes per arm and moving one makes a spike (visible on M51 in the prototype's sheet) |
| `duplicateCurve`'s fixed 60° turn | **change**: the copy goes to the middle of the widest gap |
| `bendGuides`, `warpGuidesToCurves`, `GalaxyWarpGuides` | **drop**: they speak the old guide format |
| `useStructureEdit`, `StructureEditSession`, `StructureEdit`, factors for bar length and bulge size | **drop**: a `Galaxy` holds those values |
| Optional `id` and `source` on the traced curve | **change**: required, on the galaxy's own type (Task 1) |
| Moving `poseCurves` and `poseWarp` | **drop**: already in `guideDonor/utils/warp/` |

**Two arms to four is settled: it does not work by bending.** The prototype's sheets show M51 at 3, 4 and 6 arms as the same two arms with a muddled centre, and
NGC 1300 as broken rings. So count takes another galaxy's arms (Task 10). Copying **one** arm did work on both, and stays (Task 7).

---

## Dispatch F: curves as functions

New files only, except in Task 1.

### Task 1: Every curve of a galaxy has a name

**review: yes**
**Files:** `src/@types/galaxy/GalaxyArmCurve.d.ts` (new), `src/@types/galaxy/{Galaxy,GalaxyMaps}.d.ts`, `src/utils/galaxy/namedCurves.ts` (new), `src/layers/milkyWay/field/mapModel/utils/{galaxyOfInput,galaxyMapsOf}.ts`, `tests/utils/galaxy/namedCurves.test.ts` (new)

`galaxy.arms` says where the arms should be, `galaxy.maps.curves` where the pictures have them. They must be paired after one is deleted, so place in the list will not do.

```ts
/** An arm, spur or filament of a Galaxy. */
export type GalaxyArmCurve = GalaxyCurve & {
  readonly id: string; // pairs it with the same curve in `maps.curves`; same id = same number of nodes
  readonly look: string | null; // on a copied arm: the id in `maps.curves` whose light and dust it borrows
};
namedCurves(curves: readonly GalaxyCurve[]): readonly GalaxyArmCurve[] // 'arm-1', 'spur-1', … in list order; look null
```

- `Galaxy.arms` and `GalaxyMaps.curves` become `readonly GalaxyArmCurve[]`. Whoever makes a `Galaxy` calls `namedCurves` once and uses the result in both places: `galaxyOfInput` here, A12's `inventGalaxy` and A14's `assembleGalaxy` later.
- Steps that take `readonly GalaxyCurve[]` (`MapDustInputs`) need no change.
- `parent` stays an index into its own list.
- A11's parser also refuses: a repeated id, a `look` that is not in `maps.curves`, and one id with two node counts.

- [x] `names are unique and count per kind`: arm, spur, arm → `arm-1`, `spur-1`, `arm-2`.
- [x] `a galaxy of today's settings opens unedited`: `galaxyOfInput(...)` has `arms === maps.curves`.

### Task 2: Moving a curve by its handles

**review: yes** (pose maths)
**Files:** `src/layers/milkyWay/document/utils/arms/{curveHandles,moveCurveHandle,widenCurveAt,copyCurve,removeCurve}.ts`, `src/layers/milkyWay/document/@types/CurveHandle.d.ts`, `src/layers/milkyWay/document/data/curveHandles.constants.ts` (all new), `tests/layers/milkyWay/document/utils/arms/*.test.ts`

A curve shows a few handles at even steps of its length: 8 on an arm, 4 on a spur, filament or bar lane. A handle is a place on the curve, not a node, and is never stored.

```ts
export type CurveHandle = { readonly node: number; readonly angle: number; readonly radius: number; readonly width: number };
curveHandles(curve: GalaxyArmCurve): readonly CurveHandle[]
moveCurveHandle(arms, id: string, handle: number, to: { angle: number; radius: number }): readonly GalaxyArmCurve[]
widenCurveAt(arms, id: string, handle: number, width: number): readonly GalaxyArmCurve[]
copyCurve(arms, id: string): readonly GalaxyArmCurve[]   // new id, look = source's look ?? id
removeCurve(arms, id: string): readonly GalaxyArmCurve[] // its spurs stay, parent cleared (both editors)
```

- All work in (ln radius, angle). A handle's whole offset applies at the handle and falls smoothly to zero at the next handle on each side. The node count never changes.
- **Spurs hang on their parent.** When the parent moves under a spur's first node, the whole spur moves by that offset, and so do its own spurs. A spur's first handle slides along its parent and cannot leave it.
- Limits: radius 0.02 to 1, width 0.005 to 0.3. Angles stay unwrapped: the turn nearest the old angle wins.
- `copyCurve` turns the copy to the middle of the widest angular gap between arms at the source's middle radius; spurs are not copied.
- Callers compute a drag from the curves as they were at pointer-down, not from the last move, so a drag there and back returns the same curves.

- [x] `a handle moves its stretch and nothing beyond`: nodes at the neighbouring handles and past them are identical.
- [x] `the line stays smooth`: a 0.3 rad drag turns no node-to-node step by more than half the drag.
- [x] `a spur follows its arm`: its first node is still on the parent, its shape in (ln radius, angle) is unchanged.
- [x] `a drag across the ±π line does not jump`.
- [x] `removing an arm keeps its spurs`: arms A, B, spur on B; remove A → the spur is still on B; remove B → the spur stays, parent null. Undo brings arm and link back.
- [x] `a copy lands in the widest gap`: arms at 0 and 90° → the copy lies at 225°.

### Task 3: The maps follow the curves

**review: yes**
**Files:** `src/layers/milkyWay/field/mapModel/bend/{@types/{CurveBendAt,BendMap}.d.ts,data/curveBend.constants.ts,utils/{bendMaps,curveBendBetween,commonTurn,bendRings,bendRegions}.ts}` (all new), `tests/layers/milkyWay/field/mapModel/bend/utils/bendMaps.test.ts` (new)

```ts
/** The maps with their arms moved from `maps.curves` to `arms`. Equal curves, or a square grid, return `maps` itself. */
bendMaps(maps: GalaxyMaps, arms: readonly GalaxyArmCurve[]): GalaxyMaps // result.curves === arms
```

From the prototype, with these changes:

1. **Nodes pair by index** within one id, not by length along the curve.
2. **All maps move**: `dust`, `old`, `young`, `lineLight`, `colour`, and the HII `regions`, which the prototype left behind. A map asks "which place do I read from"; a region asks the reverse, solved by a few fixed-point steps.
3. **Contrast is an edit too.** `contrast` against the paired node's gives a gain on the difference from the ring's median, so the strength slider has something to write.
4. **The whole-ring turn is the part every arm on that ring shares**, zero when one of them stayed. The prototype averaged the turns, so a small drag of one of two arms also turned the far side.
5. It decodes and encodes through `decodeGalaxyMap` / `encodeGalaxyMap`. The bend is solved once and applied to grids of different sizes (light maps are 384x128 on some galaxies, dust 192x64).

What each edit does to a map: moved → what was under the old line is under the new one; widened → spread across the line; removed → fades to its ring's median;
copied → borrows from `look`, scaled to the local ring; all arms turning together → rings turn whole, so nothing between them stretches. Light and dust keep each ring's mean.
**Always bend from the stored maps, never from bent ones**: undo is then exact, and a hundred small drags blur no more than one.

- [x] `equal curves return the same maps object`, for a structured clone of the curves.
- [x] `light, dust and H-alpha crests land on the new line`, two synthetic arms, pitch changed: value under each new line above 0.6 of the old crest.
- [x] `every ring keeps its mean` after move, copy, removal and gain: 0.5% before bytes, 2% after.
- [x] `a region on an arm is still on it after the arm moves`.
- [x] `a local drag leaves the far side alone`: one of two arms dragged by 0.3 rad; cells more than 1 rad from it change by under 1%, rings more than 1 e-fold away not at all.
- [x] `half the contrast halves the arm above its ring's median` (5%).
- [x] Time it in Node on `m51` and `ngc4254` (4 arms, 384x128), in ms. The prototype took 50 to 160 ms per edit in the bench. Over 200 ms: make the solving lattice coarser before anything else.

### Task 4: Undo as a value

**Files:** `src/@types/history/History.d.ts`, `src/utils/history/{startHistory,pushHistory,undoHistory,redoHistory}.ts` (all new), `tests/utils/history/history.test.ts` (new)

```ts
export type History<T> = { readonly past: readonly T[]; readonly now: T; readonly future: readonly T[]; readonly step: string | null };
pushHistory<T>(history: History<T>, now: T, step: string): History<T>
```

One drag sends many values and must be one undo. `step` names the gesture: a push with the same `step` as the last one replaces `now`; a new one adds to `past`.
A drag uses a fresh name per pointer-down; a slider its own name; a key press a fresh name. Undo and redo clear `step`. `past` keeps 100 entries. Entries share their maps by identity, so they cost only curves.

- [x] `a drag of 60 moves is one undo`; `two drags of one handle are two`.
- [x] `a new edit after undo drops the redo list`.
- [x] `undo returns the same object`, by identity: the picture then reuses what it had.

---

## Dispatch G: the first usable slice

### Task 5: The picture follows in steps

**review: yes** · **Same** when unedited
**Files:** `mapModel/tasks/bendMaps.task.ts` (new), `src/services/taskPool/taskRegistry.ts`, `mapModel/utils/{syncMap,mapSetOf}.ts`, `mapModel/@types/MapState.d.ts`, `field/host/@types/FieldHostTuning.d.ts`, `field/data/fieldModels.constants.ts`, `tests/layers/milkyWay/field/mapModel/utils/mapSetOf.test.ts`

- A set whose `galaxy.arms` differs from `galaxy.maps.curves` first runs the `bendMaps` task; the light and dust steps then read the bent maps, and the dust network's `curves` are `galaxy.arms`. When they are equal no task runs.
- The bent maps are kept with the set, keyed by the identities of `maps` and `arms`: a bulge or dust slider on an edited galaxy bends nothing again.
- No new waiting rule: A10's "draw the last set, finish what runs, then start the newest" is what makes the picture follow in steps.
- `FieldHostTuning.arms: readonly GalaxyArmCurve[] | null`: laid over the converted galaxy. **Temporary** (A18, when the engine is handed a whole `Galaxy`).

- [x] `a bulge edit on a bent galaxy reuses the bent maps`, by identity.
- [x] `a drag back to the start draws the unbent maps`, by identity.
- [x] In the bench, replay a 60-frame arm drag: no frame shows light and dust from different curves. (Replayed on `m51`: 0 mixed frames of 787, 7 pictures.)
- [x] Report the time from release to the new picture, and pictures per second while dragging, in ms on `m51` and an invented spiral, with each step's share. **Over 1 s a step: stop and report**, because "follows in steps" is then not what the owner agreed to.

**As built:** bending is a stopgap (owner: every galaxy's maps will be generated from its curves), so it runs inside the field model's own worker task behind `mapModel/utils/mapsForArms.ts`, not as a `bendMaps` task.

### Task 6: Drag an arm

**review: yes**
**Files:** `tools/galaxy-renderer/src/ui/StructureEditor/{StructureEditor,CurveHandles,EditorBar}.tsx` + `.module.css` (new), `src/ui/StructureEditor/hooks/{useHandleDrag,useEditorKeys}.ts` (new), `src/ui/StructureOverlay/{StructureOverlay.tsx,hooks/useStructureCurves.ts}`, `src/ui/StructureSection/StructureSection.tsx`, `src/structure/{discPointAt.ts (new),curveLines.ts}`, `@types/structure/StructureCurve.d.ts`, `@types/state/{AppState,UiState}.d.ts`, `src/state/{createStore,engineBridge}.ts`, `src/state/slices/uiSlice.ts`, `tests/tools/galaxy-renderer/src/structure/discPointAt.test.ts` (new);
**temporary** (A18): `src/state/slices/armEditSlice.ts` (`History<readonly GalaxyArmCurve[]> | null`, cleared when a galaxy loads), `engine.getGalaxy()`, `src/state/useOpenedGalaxy.ts`

`StructureEditor` and its parts take values and callbacks only, so A18 changes where they come from and not the parts:

```ts
type StructureEditorProps = {
  readonly galaxy: Galaxy;
  readonly geometry: GalaxyDescription;
  readonly frame: ViewFrame;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onEdit: (galaxy: Galaxy, step: string) => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onDone: () => void;
};
```

- The overlay draws `galaxy.arms` in Map, so there is one list of curves on screen and in the picture; `useStructureCurves` keeps only what Field and Sprites need. The "drawn by eye" and "tracer 80% sure" text comes from `galaxy.sources.arms` and `significance`.
- `discPointAt` returns null when the disc is within about 5° of edge-on: handles hide and the bar says "Tilt the view to edit".
- A pointer-down on a handle never reaches the camera; everywhere else the camera still orbits.

**Design brief**

```
Person and job: As the owner I need to change where a galaxy's arms run so that I can shape a galaxy and see it at once.
Surface: galaxy bench. "Edit curves" sits under the "Structure lines" checkbox; the bar sits at the bottom, left of the panel.
States: no curve picked ("Pick a line to edit it"); one picked; dragging; picture catching up; edge-on; galaxy without curves
  ("No arms traced on this galaxy"); one short spur; five arms with spurs; Field or Sprites chosen (button disabled: "Works in Map").
Actions and keys: pick a line -> its handles show -> Esc
  drag a handle -> line at once, picture in steps -> Esc while dragging, or Undo
  drag the square beside a handle -> arm width there -> Undo
  Tab / Shift+Tab -> next handle; arrows -> move it; + and - -> width
  Undo Cmd+Z, Redo Shift+Cmd+Z, Done Esc: printed on the buttons
Must not cover: ControlsPanel, the HUD pills, the compare button.
Widths: 1728 and 400; touch yes: handles draw at 10 px with a 24 px target.
Out of scope: snapping, multi-select, a node list, number fields.
Report: ui-ux.md self-check, two screenshots per state, one line per check.
```

- While the picture is behind for more than 1 s, the bar shows a moving indicator with "Updating the picture". Its room is reserved, so nothing jumps.
- Lines keep their colour per kind; the picked curve is also thicker, so colour is not the only sign.

- [x] `discPointAt undoes the projection`: for a tilted camera and a warped disc, projecting a point and reading it back gives the point (1e-4); near a fold the point by the grabbed handle wins.
- [x] By hand on `m51` (two arms), `ngc4254` (four), an invented barred spiral and `ngc3351` (none): drag, Esc mid-drag, undo, redo, orbit while editing, load another galaxy while editing.
- [x] After "undo all", `B same` against the unedited galaxy: 0.

### Task 7: Copy and delete an arm or spur

**As built:** Delete and undo only; "Copy" was dropped with the generator ruling.

**Files:** `src/ui/StructureEditor/EditorBar.tsx`, `src/ui/StructureEditor/hooks/useEditorKeys.ts`

"Copy" (`copyCurve`) and "Delete" (Delete or Backspace) on the picked curve; both disabled with none picked. The copy is picked, so the next drag places it. No confirmation: undo brings it back.

- [ ] Show the owner `m51`, `ngc1300`, `ngc4254` and one invented spiral: before, arm bent, arm deleted; face-on and 20°, without lines. The coordinator looks first.

---

## Dispatch G2: one editing core for both editors

### Task 7b: The correction editor and the workbench share their curve editing

**review: yes**
The curator's trace view (`tools/famous-curator/ui/trace/`) and the workbench's `StructureEditor` edit the same curves with two sets of code. After this task each rule exists once.

| Shared | Stays apart |
| --- | --- |
| curve edits: move, widen, add, split, join, copy, delete; spurs follow their arm; the sampled line | curator: panels, disc placement, `done`, saving |
| undo and redo (`History`) | workbench: 3D projection with tilt and warp, the picture |
| drawing and dragging of lines, dots, bar and bulge ellipses, given a projection | keys and toolbars of each |

- A projection is two functions: disc point to screen, screen to disc point (or null). The curator's two panel frames and the workbench's warped disc each supply one.
- **One format** (owner's ruling): what a galaxy's structure is, is one type. The galaxy document and the correction file both hold it, with the same names, units and frame.

```ts
/** The drawn structure of one galaxy. A part left out: nobody has said. `centre`: at most two, [] = nothing there. */
type GalaxyStructure = { readonly arms: readonly GalaxyArmCurve[]; readonly centre?: readonly GalaxyOutline[] };
/** A drawn outline in the disc plane, centred on the galaxy: `a` along `angle`, `b` across it. */
type GalaxyOutline = { readonly a: number; readonly b: number; readonly angle: number };
```

- Bulge and bar are one list (owner: "a bulge is just a round bar"). `centreParts` decides which is which by shape alone, nothing stores it: b/a under 0.6 is a bar (traced bars 0.21 to 0.37, bulges 0.69 to 1.00); two are always one of each, the more elongated the bar. `a >= b`, restored when a drag ends. One tool and key (`r`) in the curator. Both editors draw the outline. The bulge's half-light radius and the bar's sigma width are other quantities and stay on `GalaxyBulge` and `GalaxyBar`: no constant turns a drawn outline into them.
- A bar's half-length and angle mean the same in the outline and in `GalaxyBar`, so a galaxy holds them once. Assembling takes them from the measured bar for a galaxy nobody has drawn; a drawn outline beats the measured one.
- No centre: it is the origin. The conversion drops a centre under 0.01 from the galaxy's, printing each, and refuses one further off.
- Radius 1 is the disc stored in the same file: its full extent in a galaxy, the traced disc in a correction file. No unit field; the conversion changes no number (factor 1). A `dust-<id>` file is in its own sharp map's disc, and the two steps that rescale it (`armStarts.py`, `handStructureCurves.ts`) stay.
- A correction file holds `Partial<GalaxyStructure>`: arms left out means nobody has said.
- Judge mode is gone (owner): `verdicts`, `missed` and `CurveVerdict` leave the file and every reader that only served them. New: `done?: true`, set by the owner per galaxy; the generator trains only on done ones. The conversion refuses a file holding a verdict or a missed mark.
- A node may carry `unsure`.
- **A curve's nodes are its points** (owner's ruling): 6 to 15 of them, every one visible and draggable, more detail = more points. The line through them is a centripetal Catmull-Rom, sampled by one function (`sampleCurve`). No derived handles, no `handle` flag, no hidden nodes: `curveHandles`, `handleWeights`, the width falloff, `pull/` and `densifyCurve` go once nothing uses them. A fitted curve (about 70 samples) is reduced to its points where it enters the document or the correction file.
- The shared core lives in `src/layers/milkyWay/document/utils/arms/` (`nodes/`: sample, reduce, move, insert, remove, closest point). A drag moves one point.
- Delete with a point picked removes that point (nothing on a curve of two); with none picked it deletes the curve.
- Split (owner): the picked point becomes the end of one arm and the start of another, each with its own copy of the point and its width, as one undo. The new arm gets a new id; a spur goes to the half it starts nearest to. In the workbench `maps.curves` is cut at the matching place (`splitGalaxyCurve`), so an unedited galaxy still draws its stored maps.
- No "extend to cursor" (owner): an arm is lengthened by dragging its end point and adding points on the line, in both editors.
- An arm's band ends in a half circle at both ends (radius half the end point's width). The cap is part of the arm, for drawing and for picking; it lives in the shared core with the sampled line.
- Both editors add a point by clicking the picked line, a ghost point on hover showing where.
- Bending pairs `arms` with `maps.curves` sample for sample: both are sampled to the same number of places along the curve at that boundary, and equal points bend nothing, so a galaxy nobody edited draws its stored maps.
- A spur names its arm by `id` in both; `parent` as a list position goes.
- Every reader moves in the same change, Python ones included (`rg GalaxyAnnotation`, `rg galaxy_structures`): no second parser stays.
- **The owner's corrections are converted, not dropped.** A one-time script converts every file under `data/seeds/galaxy_structures/`, keeps nothing out, and is deleted after use. Originals are copied aside first. The owner is still tracing, so the live files are converted at the switch, not before.
- One owner per edit rule: the old copies are deleted in the same commit that switches a caller.
- Shared drag may not cost the curator its speed: under 5 ms per drag frame (p95) on `ngc0628` and `ngc4254`.
- What the owner uses in the curator stays: every key in `traceKeyHelp.ts`, autosave.

As built: the curator and workbench share the types and `src/utils/galaxy/structure/`; each still has its own drag, lines and handles. The workbench holds bar and bulge as the galaxy's own parts, not as `centre`.

- [x] Conversion check (23 files, 187 curves, against the commit before the conversion): bulge and bar became `centre` with the same numbers, parents became ids, everything else is equal; new points lie on the old line (median 0.0005 disc radii, p95 0.008, worst 0.023).
- Spurs differ on purpose (coordinator's call): in the workbench a spur follows its arm; in the curator every line is traced from a photo, so moving an arm point leaves spurs where they are.
- [x] `add, split and join keep spurs on their arm`.
- [ ] Lines of code before and after, both editors with the shared part: after is smaller.

---

## Dispatch H: the rest

Every edit goes through the store's document history (`galaxyEdited(galaxy, step)`, `editUndone`, `editRedone`, `editCancelled`), so undo covers shape sliders and drags in the order made. A write marks its `sources` entry `edited` (`editGalaxy`).

The arms and the centre are one structure for curator and workbench (`GalaxyStructure`). A galaxy document holds the centre as its `bar` and `bulge` parts; an editor sees each part with light as an outline, and a correction file stores the outlines.

### Task 8: Bar and bulge handles

**Files:** `ui/StructureEditor/`, `structure/`, and whatever the curator's outline component moves to (one shared component; `npm run move-files`)

- The curator's look and behaviour: an outline with a handle at the end of each axis, picked by clicking its line, Delete removes the picked one, one undo each.
- The bar's end handle writes `bar.length` and `bar.angle`, its side handle `bar.width`; the bulge's end handle writes `bulge.radius`, its side handle squeezes it. Through `GALAXY_MEASURES`, so handle and slider agree. Delete writes that part's `light` 0.
- A part shows only while it has light. The bar and bulge themselves move at once; the maps change once the generator reads them at `mapsForArms`.
- Coordinator's calls, easy to change: a part added by drawing gets the light and colour typical for the Hubble type (`typicalGalaxy`, as `inventGalaxy`), and total light grows by it. With one part lit, an axis ratio under 0.6 names it the bar, above it the bulge, and the light moves with the name, total unchanged. Adding (`R`, or the button) and either change are one undo each.
- Tab hides and shows the lines while the pointer or focus is in the picture, as in the curator; from the panel it moves focus. `[` and `]` step through the picked arm's points.

- [x] `dragging the bar's end writes what the slider writes`: same `Galaxy`, deep-equal.
- [x] `delete, then undo, returns the same galaxy`, by identity, for bar and bulge.

### Task 9: Arm sliders write the curves

**review: yes**
**Files:** `document/utils/arms/{withArmPitch,withArmStrength,withArmWidth}.ts` (new), `document/data/galaxyMeasures.constants.ts`, `ui/{MapModelSection,ShapeGroup}/`, `tests/layers/milkyWay/document/utils/arms/armWrites.test.ts` (new)

| Slider | Write | Limit |
| --- | --- | --- |
| `arms.pitch` | each arm's angles scaled about its inner end by `tan(old) / tan(new)`; spurs ride along | 3° or more |
| `arms.strength` | every node's `contrast` times one factor | 5% or more, so it can be dragged back |
| `arms.width` | every node's `width` times one factor | widest node 0.3 |

- Each keeps differences between arms and along an arm: it scales, never sets. One slider drag is one undo.
- A link carries these as the curves they wrote, not as rows.
- As built: the rows show in Map, and in Field and Sprites for traced curves only (a spiral recipe draws its own arms).
- Open: bending follows small pitch changes; on `ngc1300`, 15 to 35 degrees moves the lines correctly and smears the light into rings. The generator replaces bending at `mapsForArms`.

- [x] `read(write(g, v)) is v` for the three rows (1e-6), on two unequal arms with a spur.
- [x] `a bent arm stays bent when the pitch moves`.
- [x] `pitch out and back returns the curves` (1e-9).

### Task 9b: Light from the arms (invented galaxies)

**review: yes**
**Files:** `field/netPaint/`, `services/gpu/shaders/milkyWay/netPaint/`, `mapModel/utils/mapsForArms.ts`, `model/utils/createFieldModelSlot.ts`, `public/lut/netPaint/`
**Contract:** `tools/galaxy-dust/netpaint/CONTRACT.md` (grid, input channels, painter numbers, layers, reference case).

```ts
type GeneratedMaps = Pick<GalaxyMaps, 'old' | 'young' | 'lineLight' | 'colour' | 'regions' | 'edge'>;

/** The one place new curves become maps: the stored ones bent, `generated` over them. */
function mapsForArms(galaxy: Galaxy, arms: readonly GalaxyArmCurve[], generated: GeneratedMaps | null): GalaxyMaps;
```

- Only an invented galaxy with arms, drawn by Map, edited or not (`netPaintRequestOf`). Measured galaxies, Field and Sprites do not change.
- Dust stays the bent donor maps until the dust network passes; it becomes one more field of `GeneratedMaps`.
- The light depends only on `NetPaintRequest`: arms, radius, seed, bar. No other edit runs the network.
- A newer request aborts the running one and never runs beside it; the last picture stays up. A failure bends, with one console warning.
- The painter is pure and runs in a pool task; the network runs on the main thread's device, fed by the slot's loader. `dustNet.wesl` is not reused: it fixes six hidden groups and nine log-polar passes.
- Weights (988 KB) are fetched only when a galaxy needs generating.

- [x] Painter matches the reference case.
- [x] Network matches the reference output (`npx tsx tools/galaxy-dust/probeNetPaint.ts`; GPU, so not in CI).
- [x] A measured galaxy asks for nothing; a seed fixes the picture.
- [x] Sheet: six invented galaxies, today beside generated, disc and close-up, one with an arm dragged far.
- [ ] Owner's verdict on the sheet, the disc's end above all.

### Task 10: Number of arms takes another galaxy's arms

**Starts when** the generator is wired at `mapsForArms`. **review: yes**
**Files:** `document/utils/{armsFromDonor,donorArmCounts}.ts`, a task for the library load, `ui/ArmCountRow/`

- `armsFromDonor(galaxy, count, library)`: `galaxy` with a donor's arms, seeded by the galaxy's own seed. Only `arms` changes (`sources.arms` `invented`, naming the donor); the maps follow from the arms.
- A row of buttons, one per count the library holds. `arms.count.write` stays `null`. A reply after another edit or another galaxy is dropped.

- [x] `everything but arms stays`; `every offered count is what arms.count reads back`; `undo returns the same galaxy`, by identity.

### Task 11: Draw an arm

**Starts when** the generator is wired at `mapsForArms`.
**Files:** `ui/StructureEditor/`, sharing the curator's draft code

- The curator's way: `a`, click 3 or more points from the inside out, Enter finishes, Esc cancels. The curve joins `arms` with the points as clicked (`curveFromPoints`).

- [x] On `ngc3351`: draw one, drag it, undo both.

---

## Dispatch I: files and links

### Task 12: An edited galaxy can be shared

**review: yes**
**Files:** `link/{documentWireOf,galaxyFromWire,composeViewLink}.ts`, `ui/ViewLink/ViewLink.tsx`, `tests/tools/galaxy-renderer/src/link/`

- **File.** Nothing to build: the downloaded document holds `arms`, `bar` and `bulge`; maps are made from them on opening. `npm run galaxy:assemble` reads no such file.
- **Link.** Bar and bulge travel as values (a part the file lacks is added first, then written). Arms travel by id, changed curves only, as the rest of a link does: `a: { id: null | { nodes: "angle radius width contrast ..." , ... } }`, 4 decimals; `s` names where a drawn curve was split. Maps never go in a link.
- `ah` hashes the file's arms beside the edits. Over other arms, curves are left out with a console warning; maps may be rebuilt freely. A link without `ah` goes by the file's hash.
- On `m51`: one dragged arm makes a fragment of 427 characters, all nine changed 2,294.

- [x] `a link with one dragged arm holds one curve`; delete and split survive a link, spurs' parents included. (Drawing an arm is Task 11; a new id travels whole.)
- [x] `npm run galaxy-renderer:shot` on such a link gives the bench's picture.

---

## Open doubts

1. **Speed of a step** once the generator replaces bending: Task 5's 1 s stop applies to it.
2. **Irregular galaxies** have square maps and no arms: only bulge and bar handles show. Not planned.

## Definition of Done

**Can be seen**
- Open M51, drag an arm: the line moves with the pointer, the picture follows in steps, dust and light together.
- A slider drag and an arm drag undo in the order they were made; undone to the start, the picture is the opened one.
- Drag an arm that has a spur: the spur stays attached. The same on an invented galaxy.
- Download, upload, and open the view link: three times the same picture, still editable.

**Exists**
- One set of curve and outline editing code for curator and workbench; three writable arm rows in `GALAXY_MEASURES`; a short "Edit curves" part with the keys in the bench's README.

**Not in scope**
- Painting light or dust, bar-lane handles of their own, editing in the app, writing an edit back into the measured trace.
