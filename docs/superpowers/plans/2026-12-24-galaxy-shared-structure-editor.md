# One structure editor for the trace tool and the galaxy workbench

**Goal:** arms, spurs, filaments, bulge and bar are edited by one set of code in both tools. In the workbench it becomes a mode, **Edit structure**, with the
trace tool's actions and an icon toolbar. **Edit structure** is the only entry and shows the lines: there is no read-only overlay (owner, 2026-12-24).

**Owner:** "the arm editor … should have that functionality too. perhaps you can redesign it so its a mode, and i liked the toolbar with icons … both tools
can share UI and business logic … stay DRY". Also: the drawing decides how many arms there are; a whole arm can be dragged; one tool for the centre (up to two
outlines, shape says which is bar and which bulge). Still holding: every point visible; the line always smooth; click the line to add a point, ghost on hover;
scroll over a point sets its width; Delete removes the picked point, or the arm when none is picked; Tab hides the drawing; 120 fps; the curator uses Redux
Toolkit and CSS modules.

**Vocabulary**, on screen and in code: *structure* = what is drawn (curves and outlines); *curve* = arm, spur or filament; *outline* = bulge or bar;
*point* = a curve's node; *pick* = what the keys act on. "Structure lines", "Edit curves", "Show structure" and "drawing" (as a noun for the lines) go.

Supersedes Task 7b's "as built" gap in [the curve editor plan](2026-12-22-galaxy-curve-editor.md) (types and maths are shared, everything above them is written
twice) and its Task 10 (number of arms takes another galaxy's arms).

## Shape

```
tools/galaxy-editor/@types/             the types below
tools/galaxy-editor/edit/               the pure core: no React, no Redux, no screen
tools/galaxy-editor/curves/, draw/      geometry and SVG paths only the editor needs
tools/galaxy-editor/components/<Name>/  props-only React pieces
each tool                               store, undo, saving, document format, one adapter, one container
```

- **Why `tools/galaxy-editor/`** (owner ruling): only the two tools use the editor, never the app, so it does not ship under `src/`, and `src/` cannot import it. What Layer code reads stays in `src/`: the curve types and `src/utils/galaxy/structure/`, and `SpurSeed`, `StructureRecut` and `CentrePartName` in the Milky Way Layer's `@types/galaxy/structure/`. Icons and `ToolButton` stay in `shared`.
- **Drawing** = `Required<GalaxyStructure>`. A tool derives it from its document and writes the changed field back. Unchanged curves keep their identity.
- **Projection** is passed in: disc to screen and back. The curator's three panel frames and the workbench's warped disc are four of them.
- **Picks are by id and by part**, never by list position.
- **The ghost and a drag in hand are not state.** The ghost is written straight to its circle; the drag lives in one controller outside React. What is shown is one rule: the held drag's drawing, else the one derived from the document. A pointer move renders no more than it does today.
- **Undo, redo, hide, layers and leave are requests to the tool**, never core state.

## Every action

"Shared" is what both tools do after this plan. A change for a tool is marked **T** (trace) or **W** (workbench).

| Action | Trace tool today | Workbench today | Shared |
| --- | --- | --- | --- |
| Pick a curve | click it, its tile, `j` `k` `↑` `↓` | click line or band edge | click, tile, `j` `k`; `↑` `↓` with no point held |
| Hover a curve | lights it and its tile | none | both (W gains) |
| Step through points | none | `[` `]` | `,` `.` (**W** changes; T keeps `[` `]` for the seam) |
| Pick a point | click its dot | click its dot | click its dot |
| Move a point | drag | drag | drag |
| Nudge a point | none | arrows, Shift for far | arrows with a point held (**T**: `↑` `↓` then nudge) |
| **Move a whole arm** | none | none | move handle, Shift+drag on the picked line, or `m` then drag it; arrows nudge it under `m` |
| Width by square | drag | drag | drag |
| Width by wheel | over a point | over a point | over a point, one undo per gesture |
| Width of picked point by key | none | `-` `+` | `-` `=` |
| Width of whole arm | `-` `=`, width slider | none | `-` `=` with no point held, slider (**T**: with a point held they widen the point) |
| Add point on the line | click, ghost on hover | click, ghost on hover | same |
| Add point at the cursor | `l` | none | `l` |
| **Add an arm in one click** | none | number buttons replace all arms | `⇧A`: copy of the picked arm, else the strongest, in the widest gap. Number buttons removed |
| Draw a curve | `a`, clicks, `↵`; 2 points finish | `a`, clicks, `↵`; 3 points | 2 points (**W**) |
| **Draw a spur** | none (`t`, `q` after) | none | a draft whose first point is pressed on an arm's line becomes that arm's spur, the point put on the line; the status line says which is being drawn |
| **Add a spur in one press** | none | none | `⇧S`: from the held point, else the longest stretch without spurs of the picked arm; outwards and ahead, the generator's usual opening, length, width, contrast; ends picked |
| **Generate spurs** | none (a photo's spurs are traced) | none | **W only**, `g`: tops the picked arm, or every arm, up to the usual number; changes no spur there; one undo; disabled when none is missing |
| Delete point, else curve | `⌫` | `⌫` | `⌫` |
| Add or step bulge, bar | `r` | `r` | `r` |
| Drag an outline's handles | yes | yes; a squeeze can rename the part | yes; see "The centre" |
| Delete outline | `⌫` | `⌫` | `⌫` |
| Delete last draft point | `⌫`, `⌘Z` | none | `⌫`, `⌘Z` |
| Cancel a draft | `esc` | `esc` | `esc` |
| Split at point | `s` | `s` (maps cut too) | `s` |
| Join two curves | `o`, click the other | none | `o` (W joins `maps.curves` too) |
| Arm, spur, filament | `t` | none | `t` |
| Set or clear a spur's parent | `q`, click the parent | none | `q` |
| Spur follows a moved point | no, on purpose | yes | per tool (open choice 2). A whole-arm move carries spurs in both |
| Undo, redo | `⌘Z` `⇧⌘Z` | `⌘Z` `⇧⌘Z` | same |
| Esc | clears everything at once | one level at a time | one level: draft, drag, pending tool, outline or point, curve, leave (**T**) |
| Cancel a drag in hand | `⌘Z`, Tab end it | `esc` puts it back | `esc` puts it back; undo and Tab end it |
| Hide the structure | `tab`, button | `tab` over the picture | `tab`, button (W gains) |
| Arm list and count | tiles, spurs folded | number buttons | both get tiles; the count is text |
| Picked curve panel | kind, parent, points, width | a text line | both get the panel |
| Layers: arms, widths, original, bulge/bar, disc | `c b h u i` | none | `c b h u i`; "original" is the automatic trace (T) or `maps.curves` (W) |
| Face-on | `f`, a flat frame | none | `f` (W turns the camera to look down the disc) |
| Key help | `?` popover | keys on buttons | `?` popover from the action table, keys on buttons |
| What the next click does | status bar | editor bar | one `statusOfEditing` line |
| Done editing the galaxy | Done button | — | stays in T |
| Leave the mode | — | `esc`, Done | W only |
| Picture catching up | — | "Updating the picture" | stays in W |
| Saving, conflict, retry | yes | — | stays in T |
| Polar view, seam, wipe, dust, coverage, zoom, galaxy stepping, disc drawing and alignment, proposals, crosshair | `e [ ] w d v z n p y` | — | stays in T |
| Under the lines: galaxy, dust, light, young | — | buttons | stays in W |

Nothing the trace tool does is removed. Its changes: `↑` `↓` with a point held, `-` `=` with a point held, Esc in steps, "Hide drawing" reads "Hide structure".

## Whole-arm move

The arm turns about the galaxy's centre and grows or shrinks: `angle += da`, `radius *= k` on every point, from the grabbed mark at pointer-down to the pointer.
Pitch is kept, it is a plain shift in the unwrapped view, and the curve shape is the same in every view. Widths stay.

- `k` is one number for the whole arm and its spurs, limited so all of them stay inside `rules.radius`. No point is clamped alone.
- Spurs move with it in both tools (`carrySpurs`; a turn and a scale keep them exactly in place on the arm).
- A spur dragged whole in the workbench slides along its parent (its first point goes to the nearest place on it); in the curator it moves freely.
- Gestures: a handle beside the arm's middle (by length), off the line so it covers no point; Shift+drag on the picked line; tool `m`. One drag is one undo.
- Shift is free: neither tool reads `shiftKey` on a pointer event, and the workbench camera has no Shift gesture. A plain press on the line still adds a point.
- Outlines keep their own handles.

## Spurs

The rules are the generator's (`inventArms`, `INVENTED_ARMS`); no new numbers.

- `inventSpurs` holds the generator's spur part and takes the existing main arms and the caller's random stream, not a seed: `inventArms` draws mains
  and spurs from one stream, so this keeps every seed's galaxy. A tool makes its own stream from a seed.
- **Usual number** of an arm: `round((branches + segments + 0.2 × feathers.mostPerR) × the arm's run)`, the middle of the generator's draws; `grand`
  rates with two arms or fewer, else `multi`.
- **Generate** draws only branches and feathers, which leave their arm; a loose segment would not lie on the arm that owns it.
- A parent pick that would close a loop of spurs is refused.
- The candidates depend only on the main arms, and one is refused when it crosses any curve present. So a second press adds nothing: curves only get added.
- Drawn and generated spurs take `rules.newArm.look`. A first draft point lands on an arm with the same reach a press picks that arm's line.

## The number of arms

The drawing decides it. `GALAXY_MEASURES['arms.count']` already counts the drawn arms; the panel prints it.

- **Add arm** copies the picked arm, else the arm with the highest mean contrast, with `copyCurve` (middle of the widest gap; no spurs). W sets `look` to the source's, so the maps follow; T leaves `look` null. With no arm to copy it is disabled and says "Draw the first arm".
- **Remove** is Delete. **Draw** stays.
- **Removed:** `ui/ArmCountRow/`, `armsFromDonor`, `donorArmCounts`, `donorArmCountOf`, `armsFromDonor.test.ts`. `loadGalaxyDonors` stays (`openInventedGalaxy`), `inventedArmsOf` stays (`inventGalaxy`, whose draw makes only the first drawing). The "Spiral arms" slider stays: it edits the Field/Sprites spiral recipe, not drawn arms.
- **No maximum, checked in code:** `parseGalaxyDocument` limits no list; the painter (`describeArms`) loops over curves with a random stream per id; the dust network rasterises curves onto a fixed grid, so its input does not grow. The 8 in `MODEL_ARRAY_COUNTS.arms` and `CDF_MAX_ARM_COUNT` sizes the spiral recipe's arms only; drawn curves travel as `tracedCurves`. So no limit is added. Painter time with many arms is unmeasured: the click-through measures it at 8 and 12.

## The centre

One tool (`r`), at most two outlines. `centreParts` names them by shape for colour and label in both tools. The curator stores outlines as drawn.
The workbench stores `bulge` and `bar` as two parts, so its adapter converts, in `tools/galaxy-renderer/src/structure/`:

- **Parts → outlines** (`drawingOfGalaxy`): `centreOutlinesOf`, parts with `light > 0` only. Order: bulge, bar.
- **Outlines → parts** (`galaxyAfter`): an outline stands for the stored part it came from; with two, `centreParts` agrees (a bulge is round, so the bar is the longer-looking one). `withCentreOutline` writes it. An unchanged outline writes nothing, so a measured galaxy nobody touched stays as it is.

| Edit | Light | Colour and other values |
| --- | --- | --- |
| Add (`r`) | `typicalGalaxy`'s for the Hubble type (an Sb's or SBb's if the type has none); total light grows by it | `withCentrePart`: bulge radius, flattening, gr, shells; bar length, width, height, angle, gr, blobs. The core's default outline size is ignored |
| Delete | that part's `light` = 0 | the rest stays stored; the source is marked edited. Adding again takes typical values, not the old; undo restores exactly |
| Resize or turn | unchanged | bulge: `radius`; bar: `length`, `width`, `angle` |
| Lone outline squeezed under 0.6, or widened past it | moves to the other part; old part 0 | the new part gets typical colour and shape first (`withCentreOutline`, as today) |

- **An elongated bulge cannot be stored**: `GalaxyBulge` has a radius and a vertical `flattening`, no in-plane axis or angle, and `centreOutlinesOf` always gives a round one. Today the side handle of a bulge does nothing once released. Plan: in the workbench the bulge is round. `galaxyAfter` writes the radius from whichever axis was dragged, so both handles resize it; a lone outline squeezed under 0.6 becomes a bar first (the table). The shape shows as dragged while held and returns to round on release. The curator keeps elongated bulges. The core needs no rule for this. See open choice 3.
- A measured lone bar with a ratio of 0.6 or more is labelled "Bulge" by shape while the galaxy still holds a bar; nothing changes until it is dragged, and Delete takes the stored part.

## Contracts

```ts
// tools/galaxy-editor/@types/ — one type per file
export type DiscMark = { readonly angle: number; readonly radius: number };

export type DiscProjection = {
  /** Null where the point cannot be drawn. */
  readonly toScreen: (angle: number, radius: number) => readonly [number, number] | null;
  /** `near` picks the turn and, on a folded disc, the sheet. Null near edge-on. */
  readonly fromScreen: (x: number, y: number, near: DiscMark) => DiscMark | null;
  /** Horizontal period when angle runs across; null otherwise. */
  readonly wrap: number | null;
};

export type StructureDrawing = Required<GalaxyStructure>;

export type StructurePick =
  | { readonly type: 'curve'; readonly id: string; readonly node: number | null }
  | { readonly type: 'outline'; readonly part: 'bar' | 'bulge' };

export type StructureEditing = {
  readonly pick: StructurePick | null;
  /** What the next press does. */
  readonly tool: 'select' | 'draw' | 'move' | 'join' | 'parent';
  readonly draft: readonly DiscMark[];
  /** The arm the draft's first point lies on: it will be that arm's spur. */
  readonly draftParent: string | null;
  readonly hover: string | null;
  /** The curve a wheel gesture is widening; its band shows with widths off. */
  readonly scrolled: string | null;
};

/** The differences between the tools, as values. */
export type StructureRules = {
  /** Point edits carry spurs, and a spur's first point stays on its parent. */
  readonly spursFollow: boolean;
  /** Curator [0.005, Infinity]; workbench CURVE_RADIUS_LIMITS. */
  readonly radius: readonly [number, number];
  /** Outline half-axes: curator [0.01, Infinity]; workbench [0.01, 1]. */
  readonly outlineAxis: readonly [number, number];
  /** The ids in `maps.curves`, empty in the curator. A new curve reuses none; a copy may name one as its `look`. */
  readonly mapCurveIds: readonly string[];
  readonly newArm: { readonly width: number; readonly contrast: number; readonly look: string | null };
  readonly spurs: SpurMaker;
};

/** The galaxy generator's spur rules, passed in: the core may not import a Layer. */
export type SpurMaker = {
  /** One spur leaving `arm` at `root`; under two nodes means no room. */
  readonly one: (arms: readonly GalaxyArmCurve[], arm: GalaxyArmCurve, root: GalaxyCurveNode) => readonly GalaxyCurveNode[];
  /** What would bring arm `armId`, or every arm, to the usual number; null in a tool that invents none. */
  readonly missing: ((arms: readonly GalaxyArmCurve[], armId: string | null) => readonly SpurSeed[]) | null;
};
// src/layers/milkyWay/@types/galaxy/structure/ (Layer code reads it)
export type SpurSeed = { readonly parent: string; readonly nodes: readonly GalaxyCurveNode[] };

export type StructureCommand =
  | { readonly type: 'press'; readonly pick: StructurePick | null } // completes a pending join or parent
  | { readonly type: 'tool'; readonly tool: StructureEditing['tool'] }
  | { readonly type: 'draftPoint'; readonly at: DiscMark; readonly on: string | null } // `on`: the line pressed
  | { readonly type: 'addSpur' }
  | { readonly type: 'generateSpurs' }
  | { readonly type: 'dropDraftPoint' }
  | { readonly type: 'finishDraft' }
  | { readonly type: 'addArm' }
  | { readonly type: 'stepBack' }
  | { readonly type: 'stepCurve'; readonly by: 1 | -1 }
  | { readonly type: 'stepPoint'; readonly by: 1 | -1 }
  | { readonly type: 'movePoint'; readonly to: DiscMark }
  | { readonly type: 'moveArm'; readonly from: DiscMark; readonly to: DiscMark }
  | { readonly type: 'insertPoint'; readonly at: number }
  | { readonly type: 'setPointWidth'; readonly node: number; readonly width: number }
  | { readonly type: 'scaleWidth'; readonly factor: number }
  | { readonly type: 'setMeanWidth'; readonly width: number }
  | { readonly type: 'setOutline'; readonly part: 'bar' | 'bulge'; readonly handle: 'a' | 'b'; readonly to: DiscMark }
  | { readonly type: 'releaseOutline' }
  | { readonly type: 'addOrStepOutline' }
  | { readonly type: 'delete' }
  | { readonly type: 'split' }
  | { readonly type: 'cycleKind' }
  | { readonly type: 'parent' };

/** A cut or join of curves, for what is paired with them by id. The core chose the ids; no tool recomputes them. */
// src/layers/milkyWay/@types/galaxy/structure/ (Layer code reads it)
export type StructureRecut =
  | { readonly type: 'split'; readonly id: string; readonly node: number; readonly outer: string }
  | { readonly type: 'join'; readonly keep: string; readonly other: string };

/** The same `drawing` object when nothing drawn changed: the tool then makes no undo step. */
export type StructureResult = {
  readonly drawing: StructureDrawing;
  readonly editing: StructureEditing;
  readonly recut: StructureRecut | null;
};

applyStructureCommand(drawing, editing, command, rules): StructureResult
pruneEditing(drawing, editing): StructureEditing // after undo, redo or a new galaxy
```

The action table is the only list of actions. Toolbar, keyboard and key help read it.

```ts
export type StructureRequest =
  | { readonly type: 'undo' | 'redo' | 'hide' | 'leave' | 'faceOn' }
  | { readonly type: 'layer'; readonly layer: 'curves' | 'bands' | 'auto' | 'ellipses' | 'disc' };

export type StructureEnv = {
  readonly drawing: StructureDrawing;
  readonly editing: StructureEditing;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly hidden: boolean;
  readonly cursor: DiscMark | null;
  readonly projection: DiscProjection | null;
  readonly rules: StructureRules;
};

export type StructureAction = {
  readonly id: string;
  /** `KeyboardEvent.key`, lower case; `mod+` and `shift+` prefixes. */
  readonly keys: readonly string[];
  readonly label: string;
  /** With an icon it is on the toolbar; without, keys and help only. */
  readonly icon?: ComponentType<Pick<IconProps, 'size'>>;
  readonly enabled: (env: StructureEnv) => boolean;
  /** Left off the toolbar, keys and help where false. */
  readonly shown?: (env: StructureEnv) => boolean;
  readonly pressed?: (env: StructureEnv) => boolean;
  readonly run: (env: StructureEnv) => StructureCommand | StructureRequest | null;
};

// tools/galaxy-editor/components/StructureToolbar/data/structureActions.constant.ts — three rows of it
{ id: 'move', keys: ['m'], label: 'Move arm', icon: ArmMoveIcon,
  enabled: (e) => !e.hidden && e.editing.pick?.type === 'curve',
  pressed: (e) => e.editing.tool === 'move',
  run: () => ({ type: 'tool', tool: 'move' }) }
{ id: 'addArm', keys: ['shift+a'], label: 'Add arm', icon: ArmAddIcon,
  enabled: (e) => !e.hidden && e.drawing.arms.some((c) => c.kind === 'arm'),
  run: () => ({ type: 'addArm' }) }
{ id: 'undo', keys: ['mod+z'], label: 'Undo', icon: UndoIcon,
  enabled: (e) => e.editing.draft.length > 0 || e.canUndo,
  run: (e) => (e.editing.tool === 'draw' ? { type: 'dropDraftPoint' } : { type: 'undo' }) }
```

The tools' edges:

```ts
// workbench: tools/galaxy-renderer/src/structure/
drawingOfGalaxy(galaxy): StructureDrawing             // arms is `galaxy.arms` itself
galaxyAfter(galaxy, drawing, recut): Galaxy           // the centre table above; a recut is repeated on maps.curves
// curator: tools/famous-curator/ui/state/document/
drawingOfDoc(doc, base): StructureDrawing             // doc.arms ?? base.traceCurves, doc.centre ?? base.tracedCentre
docAfter(doc, base, drawing): TraceDoc                // writes only a changed field; no centre left and none traced = unsaid
```

## Ground preparation

The ideal diff is: the action table, a command function, shared components, two adapters. Four things force special cases today, and go first. Each is its own
commit with no change in behaviour, on the same branch. The greenfield cross-check by a second agent was not run.

| Blocker | Where | Prep |
| --- | --- | --- |
| Curator picks by list position; join has index arithmetic | `selectionSlice.ts`, `watchPickSaga.ts:37` | P2 |
| Two disc-screen mappings with different shapes | `PanelFrame.d.ts`; `projectDiscPoint` and `discPointAt` called inline | P1 |
| Workbench edit rules live inside a 349-line component | `StructureEditor.tsx:120-260` | P3 |
| Code names differ from the words on screen | `uiSlice.ts` `curveEditing`, `structureOverlay`, `linesHidden` | P4 |

## Order and clashes

**PR #1256** (`galaxy-trace-tool`, may merge any time). Merging it into this branch today conflicts in 16 files (`git merge-tree`), 9 of them curator code, mostly
add/add. Curator files this plan edits differ from the PR in `documentSlice.ts`, `TraceOverlay.tsx`, `TraceProposalShape.tsx`, `useTraceGhost.ts`,
`useTraceKeys.ts`. The PR also has `TraceEllipseShape.tsx` and its own `curveFromPoints` and `ellipsePoint`, and has dropped `copyCurve`, `carrySpurs` and
others the effort branch still has.

1. **Task 0, first:** merge `galaxy-trace-tool` into the effort branch and resolve once. Keep the effort's shared files (`OutlineShape`, `ghostOnCurve`, `copyCurve`, `carrySpurs`); delete the PR's duplicates.
2. **When #1256 lands as squash `S`:** check `git diff $(git merge-tree --write-tree S^ <merged PR head>) S` is empty, then `git merge S^` and `git merge -s ours S`. Without this, every file edited here comes back as a whole-file add/add conflict.
3. PR commits added after task 0 are merged from the branch before step 2.

**`galaxy-panel-redesign`** (uncommitted in its worktree on 2026-12-24) rewrites `ControlsPanel`, `ViewSection`, `MapModelSection`, replaces `StructureSection`,
and adds `ToolButton`, `ToggleRow`, `PanelRow`, `PanelSection`, `ResetIcon`, `OverlayLinesIcon`. Tasks 0, P1–P3 and 1–3 can run beside it. P4 and 4–10 start
after it is merged.

```
0 → P1 → P2 → 1 → 2 → 3 → 4 (curator state) → 5 (curator picture) → 6 (curator chrome)
          P3 → 7 (join on a galaxy)                                    ↓
   [panel redesign merged] → P4 ──────────────────→ 8 (mode) → 9 (panel, face-on) → 10 (arm count row)
```

The curator switches first: it proves the shared parts against its tests before the workbench depends on them.

## Rules for every task

- A rule exists once: the commit that switches a caller deletes the old code.
- Move with `npm run move-files -- <from> <to>` (`--dry` first), rename with `npm run refactor` (`.claude/skills/refactor/SKILL.md`). No `git mv` with hand-edited imports.
- `tools/galaxy-editor/components/**`: the `create-component` skill, `<Name>Props`, a CSS module, no store. Anything seen: `docs/superpowers/conventions/ui-ux.md`, with the report it asks for.
- Curator tests in `tests/tools/famous-curator/trace/` keep their names and assertions; only their setup may change.

## Prep

### Task 0: Merge the trace tool PR into the effort branch
**Files:** the 16 conflicts. **Done:** typecheck and `tests/tools/famous-curator` green. The controller does it.

### Task P1: One projection type
**Files:** `tools/galaxy-editor/@types/{DiscProjection,DiscMark}.d.ts` (new); curator `PanelFrame.d.ts`, `faceOnFrame/skyFrame/unwrappedFrame.ts` and readers (`toPanel`→`toScreen`, `fromPanel`→`fromScreen`; `PanelFrame` takes `wrap` from it, adds `width` and `height`, and its two mappings never return null; `DiscMark` replaces `TraceMark`); `tools/galaxy-renderer/src/structure/discProjection.ts` (new, over `projectDiscPoint` and `discPointAt`), used by `StructureEditor` and `screenHandlesOf`.
**Test:** none new; `frames.test.ts`, `discPointAt.test.ts`.

### Task P2: The curator picks by id
**review: yes** (state, sagas)
**Files:** `TraceSelection.d.ts`, `selectionSlice.ts`, `watchPickSaga.ts`, `documentSlice.ts`, `runTraceKey.ts`, `createTraceDrag.ts`, `applyDrag.ts`, `TraceDragTarget.d.ts`, `TraceOverlay.tsx`, `TraceArmList.tsx`, the containers.
`curve: number` becomes `id: string`; `ellipse: number` becomes `part`. Tile numbers stay list positions, computed where drawn.
**Test:** existing `runTraceKey`, `createTraceDrag`, `traceSagas`. Add `a join keeps the held arm picked whichever comes first in the list`.

### Task P3: The workbench's edit rules leave the component
**Files:** `tools/galaxy-renderer/src/structure/{drawingOfGalaxy,galaxyAfter}.ts` (new), `StructureEditor.tsx`, `src/layers/milkyWay/document/utils/arms/splitGalaxyCurve.ts` (becomes `recutMapCurves`: the maps half only, given a `StructureRecut`; `StructureRecut.d.ts` lands here). A split recut does not mark `sources.arms` edited, as before.
**Test:** `tests/tools/galaxy-renderer/src/structure/galaxyAfter.test.ts`: `arms is the galaxy's own list`; `an unchanged drawing returns the same galaxy`; `a removed outline writes that part's light 0 and keeps its other values`; `an added outline takes the typical light, colour and shape`; `a lone outline squeezed to a bar carries its light`; `either handle of a round bulge sets its radius`; `a lone wide bar is deleted as a bar`; `a split recut cuts maps.curves at the matching place, under the same outer id`.

### Task P4: Names
After the panel redesign, which removes the "Show structure" button and its state. **Files:** `uiSlice.ts`, `UiState.d.ts`, `defaultUiState.ts`, readers (`npm run refactor rename-prop`): `curveEditing`→`editingStructure`, `linesHidden`→`structureHidden`; `ui/CurveEditing/`→`ui/StructureModeContainer/` (`move-files`). Label "Edit structure". No test.

## The shared core

### Task 0b: The generator's spurs as a function
**review: yes** (random draw order)
**Files:** `src/layers/milkyWay/document/utils/invent/spurs/{inventSpurs,branchSpur,featherSpur,nodeOfArms}.ts`, `tools/galaxy-editor/spurs/{armClassOf,armWindingOf,spurStream,inventedSpur,inventedMissingSpurs}.ts`, `invent/arms/{appendCurve,curveFits,shadedNodes,inventArms}.ts`. A tool composes `rules.spurs` as `{ one: inventedSpur, missing: inventedMissingSpurs }`; the curator passes `missing: null`.
**Test first:** `inventArms.test.ts`: `a seed still draws the same galaxy` (a digest taken before the move); `a second top-up adds nothing` (in `spurs/inventedMissingSpurs.test.ts`).

### Task 1: Types and curve commands
**review: yes** (pose maths)
**Files:** `tools/galaxy-editor/@types/*.d.ts`; `tools/galaxy-editor/edit/{applyStructureCommand,pruneEditing,moveArm}.ts` and one file per command group; `tests/tools/galaxy-editor/edit/*.test.ts`. Reuses `insertNode`, `removeNode`, `setNodeWidth`, `moveNode`, `splitCurve`, `joinCurves`, `removeCurve`, `copyCurve`, `carrySpurs`, `curveFromPoints`, `newCurveId`.
**Tests:**
- `delete takes the held point and holds its neighbour`
- `a held point on a curve of two never falls through to deleting the curve`
- `delete with no point takes the curve; its spurs stay without a parent`
- `spursFollow moves a spur with a moved point, and leaves it when false`
- `a scale of width takes the held point, else every point`
- `a join keeps the held curve picked`
- `splitting or joining reuses no id in mapCurveIds, and names what it did in recut`
- `a copy's look is a map curve or null`
- `add arm copies the picked arm, else the strongest, into the widest gap, and picks it`
- `a moved arm keeps its pitch and widths`; `its spurs move by the same turn and scale`
- `a move past the radius limit stops as one, not point by point`
- `a spur moved whole stays on its parent when spurs follow`
- `a drag across the ±π line does not jump`
- `add spur leaves the held point outwards and ahead, and is picked`; `with no point held it takes the longest stretch without spurs`
- `generate adds only what is missing and changes no spur there`; `a second generate returns the same drawing object`
- `a command that changes nothing returns the same drawing object`; `an untouched curve keeps its identity`

### Task 2: Draft, outlines, Esc
**Files:** same folders.
**Tests:** `two points finish a curve with the rules' width, contrast and look`; `a draft begun on an arm finishes as its spur, the first point on the line`; `one point does not`; `a point drafted past the radius limit lands on it`; `addOrStepOutline adds what is missing, then steps between the two`; `a squeeze to a bar keeps the pick on it`; `the axes swap only on release`; `stepBack goes draft, pending tool, point, curve, one a press`; `prune drops a pick, point or hover that undo took away`.

### Task 3: The action table and keys
**Files:** `tools/galaxy-editor/components/StructureToolbar/data/structureActions.constant.ts`, `.../utils/{actionForKey,statusOfEditing,keyHelpRows,nudgeCommand}.ts`, `tools/galaxy-editor/@types/{StructureAction,StructureEnv,StructureRequest}.d.ts`, `packages/shared/src/components/icons/{ArmMoveIcon,ArmAddIcon,CurveKindIcon,SpurParentIcon,AddPointIcon,SpurAddIcon,SpursGenerateIcon,RedoIcon}/`. Face-on stays enabled while hidden.
`keyHelpRows` adds the pointer gestures, Shift+drag among them.
**Tests:** `no two actions share a key`; `a hidden structure leaves only hide, undo, redo and layers enabled`; `undo with a draft drops a point, not an edit`; `Esc with nothing picked asks to leave`; `arrows nudge a held point, the arm under move, and step curves otherwise`; `every key of the old trace list has an action or is one of its view keys` (fixed list).

**As built (tasks 4–6):** `createTraceDrag` stays as the curator's thin adapter over `createStructureDrag`; the draw
helpers live in `tools/galaxy-editor/draw/`; `ArmTile` and `TurnCopies` are components of their own; the curator
took the shared spacing tokens; its View section lost the Hide drawing and Face-on rows (both are on the toolbar).
The curator's edits are made by `watchStructureSaga` on the `structureCommanded` action; its `runStructureCommand` is gone.

## The curator switches

### Task 4: State and keys
**review: yes**
**Files:** `ui/state/document/{documentSlice,drawingOfDoc,docAfter}.ts`, `selection/selectionSlice.ts`, `trace/utils/{runStructureCommand (new),createTraceDrag}.ts`, `trace/hooks/useTraceKeys.ts`, containers (all under `tools/famous-curator/`).
One action, `structureApplied({ result, step })`, taken by both slices; `runStructureCommand` calls the core once and dispatches it. `step` is the gesture's name or a fresh one.
**Deletes:** the curve and outline reducers (about 150 lines of `documentSlice.ts`), `watchPickSaga.ts`, `applyDrag.ts`, the editing half of `runTraceKey.ts` (view keys stay the curator's own), the editing rows of `traceKeyHelp.ts`.
**Test:** the existing suite; add `an edit writes only the field it changed`.

### Task 5: The picture
**review: yes** (frame time)
**Files:** new `tools/galaxy-editor/components/{StructureDrawing,CurveShape,PointHandles,DraftCurve}/` (`PointHandles` includes the move handle); `StructureDrawing/hooks/useGhostPoint.ts` (from `useTraceGhost`, ref writes only); `tools/galaxy-editor/edit/createStructureDrag.ts` (from `createTraceDrag`: rAF-coalesced, every move computed from the drawing at pointer-down, Shift on the picked line starts `moveArm`, emits a command and a step name); `move-files` `curveOutline`, `widthEnds`, `armThumbPath` to `tools/galaxy-editor/draw/`; `--structure-*` tokens in `packages/shared/src/styles/tokens.css` replace both colour sets.
**Deletes:** `TraceOverlay.tsx` (disc, proposals and cursor become children passed in), `TraceCurveShape.tsx`, `TraceNodeHandles.tsx`, `useTraceGhost.ts`, `createTraceDrag.ts`, `kindColours.ts`, `TraceTurns.tsx` (moves).
**Keeps:** `memo` per curve keyed on curve and projection identity; `px` a separate prop; the same element objects in every turn copy; stable callbacks.
**Test:** `any number of moves in a frame make one command`; `a drag there and back returns the same curves`; `Shift on the picked line moves the arm and adds no point`. Frame time below, before and after.

### Task 6: Toolbar, list, panel, help
The strip includes add spur; generate spurs is not shown in the curator (`rules.spurs.missing` is null).
**Files:** new `tools/galaxy-editor/components/{StructureToolbar,StructureArmList,PickedCurve,LayerToggles,StructureKeyHelp}/`, `StructureToolbar/hooks/useStructureKeys.ts` (a focused button keeps Enter, a slider keeps arrows, the help popover takes Esc first).
`StructureToolbar` takes `env`, `onAction` and an `extra` slot for the tool's own buttons. `ToolButton` from `shared` gains a side placement for a vertical strip.
**Deletes:** `TraceToolStrip`, `TraceArmList`, `TraceArmTile`, `TraceSelected`, `TraceKeyHelp` and their CSS; `ui/components/ToolButton.*` once `TraceStatusBar` and `TraceViewSection` use the shared one.
**Test:** none new; `TraceStatusBar.test.tsx`, `useTraceKeys.test.tsx`.

## The workbench mode

### Task 7: Join on a galaxy, and in a link
**review: yes** (link format, maps)
**Files:** `src/layers/milkyWay/document/utils/arms/recutMapCurves.ts`, `galaxyAfter.ts`, `tools/galaxy-renderer/src/link/{armsToWire,armsFromWire}.ts`.
A `join` recut joins the same two in `maps.curves` and points any `look` of `other` at `keep` (the parser refuses a look that is not in the maps). A link carries the maps' curves a split or join changed as `m`, the shape `a` has, in place of `s`. (The plan first said `j: { [keep]: other }`: one galaxy cannot say which two were joined, and cuts and joins would have to replay in order. `armsHash` still hashes what it did, so old links open; an old split link keeps its arms and loses only the halves' own strength.) Kind, parent and copied arms already travel with a curve.
**Test:** `a join keeps both stretches of light`; `a copy that borrowed the joined arm still opens`; `a join survives a link`.

Design brief (`ui-ux.md`) for tasks 8 and 9:

```
Person and job: As the owner I need to reshape a galaxy's arms with the trace tool's tools so that I see the result on the galaxy at once.
Surface: galaxy bench. "Edit structure", the only way to see the lines; in the mode an icon strip left of the panel, and the panel holds only what editing needs.
States: nothing picked; curve; point; outline; drawing; moving; join or parent waiting; dragging; picture catching up; edge-on ("Tilt the view to edit");
  no arms; hidden; Field or Sprites (button disabled: "Works in Map"); no galaxy.
Actions and keys: the action table; Done and Esc leave. Keys printed on the toolbar, full list under "?".
Camera and drawing: a press on a point, handle, outline or the picked line edits. A press anywhere else turns the camera; a wheel anywhere but a point zooms.
  A press that moves under 4 px picks, or places a draft point. Face-on button (f).
Must not cover: the panel, HUD pills, compare button.
Widths: 1728 and 400 (phone: strip only, the panel is away as today); touch yes.
Out of scope: snapping, multi-select, number fields, saving back to a trace.
```

### Task 8: The mode's picture and toolbar
**review: yes** (camera, state)
Passes `{ one: inventedSpur, missing: inventedMissingSpurs }` as `StructureRules.spurs`, so add spur and generate spurs are on the strip.
**Files:** `tools/galaxy-renderer/src/ui/StructureModeContainer/`, `ui/StructureSvg/` (full-window SVG with `StructureDrawing`; window-level picking from `usePickCurve`; the capture-phase wheel from `useWidthWheel`).
The container holds `StructureEditing` in component state, keyed to the galaxy; drawing and undo stay in `documentSlice`. A command goes `applyStructureCommand` → `galaxyAfter(galaxy, drawing, recut)` → `galaxyEdited({ galaxy, step })`; Esc on a drag dispatches `editCancelled`.
**Deletes:** `StructureOverlay.tsx` (no read-only overlay), all of `ui/StructureEditor/` (1,234 lines), `screenHandlesOf.ts`, `@types/structure/{ArmDraft,CurveDrag,CurveKeysInput,EditorKeys,HandleDragInput,OutlineDrag,OutlineDragInput,ScreenHandle}.d.ts`.
**Test:** none new. Click-through and frame time below.

### Task 9: The mode's panel and face-on
**Files:** `ui/StructurePanel/` (new; the only place the lines' layers are set): Done, `StructureArmList` with the arm count, `PickedCurve`, `LayerToggles`, the redesign's under-the-lines picker; `ControlsPanel.tsx` shows it in place of the sections while editing; `tools/galaxy-renderer/src/structure/faceOnPose.ts` → `engine.setView` (the camera stops at 1.5 rad of elevation; disc `+x` right, `+z` down, as the curator's face-on); README "Edit structure".
**Test:** `face-on puts +x to the right and +z down`.

### Task 10: The arm count row goes
**Files:** `MapModelSection.tsx` (the count as text from `GALAXY_MEASURES['arms.count']`).
**Deletes:** `ui/ArmCountRow/`, `armsFromDonor.ts`, `donorArmCounts.ts`, `arms/donorArmCountOf.ts`, `armsFromDonor.test.ts`; `GalaxyGuideDonor.curves` if nothing else reads it (leave the library's bytes).
**Test:** none new.

**As built (tasks 8–10):**
- The editing state is a Redux slice, `structureSlice`, not the container's state: the panel and the picture are separate
  subtrees. `state/structure/runStructureCommand` is the one way in.
- The picture is `ui/StructureMode` (gate: `ui/StructureModeContainer`) with `ui/StructureSvg`; the panel is `ui/StructurePanel`.
- The panel has no Done: the "Edit structure" button toggles. The phone toolbar has one, since the panel is away there.
  `ModelSelect` and `GalaxySection` stay above the panel; `useViewLink` moved to `ControlsPanel` so the address keeps up.
- `galaxyCurveLines` and the rest of the old read-only line chain went too.
- The arm count is a plain row, "Arms drawn", in the Arms group.
- Frame time: not judged. The dev build under load average 20–46 gave p95 of 47–220 ms both before and after; medians
  after were equal or lower. Repeat on a quiet machine.

## Size

| | Out | In |
| --- | --- | --- |
| Workbench editor, its types and helpers | about 1,450 | about 420 (adapter, join, containers, panel) |
| Trace tool components, keys, reducers, sagas | about 1,500 | about 200 (adapter, containers) |
| Arm count row and donor arms | about 190 | about 5 |
| Shared core (types 130, commands 420, drag 100) | | about 650 |
| Shared components, hooks, table, CSS, icons | | about 1,300 |
| **Total source** | **about 3,140** | **about 2,575** |
| Tests | about 50 | about 420 |

Estimates from `wc -l`. About 550 source lines fewer while the workbench gains join, kinds, parents, whole-arm width and move, add arm, add at cursor, draft undo,
arm list, layers, face-on, key help and the toolbar. If `/feature-done` finds the source total grew, that is a finding.

## How it is checked

**Core tests:** Tasks 1–3, P3, 7. Curator: its existing suite.

**Trace tool, by hand** (`#trace/`, `ngc0628`, `ngc4254`, one dust map, one galaxy with no disc):
1. Pick by line, tile, `j`/`k`; hover lights both.
2. Drag point and width square; wheel on a point; one `⌘Z` takes back each.
3. Ghost on the line, click to add; `l` at cursor; `,` `.`; arrows.
4. Move an arm with spurs by handle, Shift+drag and `m`, in the photo, face-on and polar panes; one undo each.
5. Draw with `a`, `⌘Z` a draft point, `↵`; `⇧A`; split, join, `t`, `q`; `⌫` point, then arm.
6. `r` twice, drag handles past each other, release, `⌫`.
7. Each view key; polar view across the seam; `tab` during a drag.
8. Esc one level at a time; save shows Saved; reload gives the same; `n` `p`.

**Workbench, by hand** (`m51`, `ngc4254`, an invented barred spiral, `ngc3351`):
1. Enter from the button; Esc steps out and leaves; Done leaves.
2. Steps 1–6 above; the picture follows in steps; "Updating the picture" after 1 s.
3. Orbit and zoom between edits, and Shift+drag off the line; `f`; tilt to edge-on.
4. Split, join, move, add; undo to the start: `B same` 0. Share a link after a join and a copy.
5. Add arms to 8, then 12: the picture still makes; report the time per step.
6. Delete and add bulge and bar; squeeze a lone bulge; load another galaxy while editing; switch to Field; phone width.

**Frame time.** Before Task 4 and before Task 8, record a 3 s point drag with a Chrome performance trace (curator: `ngc0628`, `ngc4254`, both panes; workbench: `m51`, `ngc4254`, curve drag and bar drag). After tasks 5, 6, 8 repeat it, plus a whole-arm drag. Pass: script and layout per frame p95 under 5 ms in the curator; in the workbench no more than 0.5 ms over its baseline. Report ms and the load average. Also count React renders on a hover: two tiles and one curve.

## Definition of Done

**Can be seen**
- Every row of the action table works in the tools the "Shared" column names.
- "Edit structure" swaps the panel and shows the lines and the icon strip; Esc walks back out; outside the mode no lines are drawn.
- A whole arm drags with its spurs; "Add arm" lands in the widest gap; the panel's arm count follows the drawing; no number buttons.
- The click-through lists pass, and the frame times hold.

**Exists**
- `tools/galaxy-editor/edit/`, one action table, the shared components; no `ui/StructureEditor/`, no `ui/ArmCountRow/`, no second key handler, no second toolbar.

**Not in scope**
- Saving a workbench edit back into a trace; an in-plane bulge ellipse in the galaxy format; painting light or dust.

## Open choices

1. **The curator's three changes** (Esc in steps; `-` `=` on a held point widen that point; `↑` `↓` on a held point nudge). Recommend: take them, so one rule holds in both tools.
2. **Spurs when one point of their arm moves, in the curator.** Recommend: keep them still (`spursFollow: false`); each line there is traced from the photo.
3. **Elongated bulge in the workbench.** Recommend: round (above). The full fix is a galaxy that stores `centre` outlines instead of named `bar` and `bulge` parts (it would also end the lone-wide-bar label above); it touches the document parser, links and both bulge renderers, so it is a separate feature.
