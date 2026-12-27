# Nebula workbench: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development, under `docs/superpowers/conventions/sdd-execution.md`. Steps use checkbox (`- [x]`) syntax.

**Goal:** a local dev app that shows a nebula volume, tunes its look and its recipe's depths, re-bakes it, compares it with the telescope image, and saves both files.

**Architecture:** `packages/nebula-workbench`, shaped like the galaxy bench (`tools/galaxy-renderer`): one Redux store, a fullscreen `Viewport`, floating panels, and an engine bridge that is the only code touching the engine handle. It draws with the `nebulae` Layer's own renderer. A Vite plugin serves and writes the recipe and look, and runs the coarse bake.

**Spec:** `docs/superpowers/specs/2026-12-27-nebula-volumes-design.md`, the workbench part of stage 1 (R6, R10).

## Global constraints

- Branch `nebula-workbench`, stacked on `nebula-pillars`. The lower branch is merged upward; never rebase.
- Serial dispatches in this worktree. Commit with explicit `git add <paths>`. New files follow `.claude/rules/`.
- Shared UI first: a component the galaxy bench or the app already has is moved to `packages/shared` and used, never copied (R10).
- Moves are their own commits, with no behaviour change.
- The package imports `packages/shared` by name, `@cosmomap/shared/src/…`, in TypeScript and in CSS `composes`, never by a relative path (owner's ruling; ADR 0017's amendment).
- It imports itself and `@cosmomap/shared` freely; anything else only from the boundary test's list.
- The package passes every convention test, and is a root in each one that lists roots, from its first commit and with no exemption (owner's ruling; list in Task 4).
- Local only: no `:build` script, no deploy subpath.
- Read `docs/superpowers/conventions/ui-ux.md` and load `create-component` before any component work.

## Review focus

1. **One march.** The bench and the app draw the same pixels for the same look; no second shader, no second set of uniforms.
2. **The dev endpoint** writes only `data/nebulae/<known id>/{recipe,look}.json` and the raw cache's `draft/`, only for requests from this machine and this page.
3. **A bake never touches** `public/data` or the full bake's cache.
4. **The galaxy bench looks the same** after the moves.

---

### Task 1: Shared UI moves

**Files:** moved with `npm run move-files`, never `git mv`:

```
src/components/common/CollapsibleSection   → packages/shared/src/components/common/CollapsibleSection
src/components/common/CopyButton           → packages/shared/src/components/common/CopyButton
src/components/common/SliderGroup          → packages/shared/src/components/common/SliderGroup
src/components/common/PillButton           → packages/shared/src/components/common/PillButton
src/components/icons/{PlayIcon,PauseIcon}  → packages/shared/src/components/icons/…
src/components/AutoRotateToggle            → packages/shared/src/components/AutoRotateToggle
tools/galaxy-renderer/src/ui/PassTimings   → packages/shared/src/components/PassTimings
tools/galaxy-renderer/src/ui/Hud           → packages/shared/src/components/Hud
tools/galaxy-renderer/src/ui/TonemapSelect → packages/shared/src/components/TonemapSelect
```

and what they drag along: `PerfReport`, `PassTiming`, `ToneMapCurve`, `src/data/toneMapCurve.ts`, and their tests.

`src/components/SettingsPanel/CollapsibleSection.tsx` is another component and stays.

- [x] Commit `refactor(shared): the bench components move to the shared package` (moves only).
- [x] `Hud` loses its galaxy props, in its own commit:

```ts
type HudProps = {
  readonly title: string;
  readonly perf: PerfReport;
  /** Scene facts after the frame-time pill, already formatted: "120k stars". */
  readonly badges: readonly string[];
};
```

- [x] The loading and fallback cards in the galaxy bench's `Viewport` become `packages/shared/src/components/GpuBootStatus`, props `{ status: GpuBootState; loadingLabel: string; errorDetail: string }` with `GpuBootState = 'loading' | 'live' | 'no-webgpu' | 'no-adapter' | 'error'`; the galaxy bench uses it. Same commit or its own.
- [x] Done when: `typecheck:fast`, `tests/conventions`, the moved tests and `npm run galaxy-renderer:probe` pass.

### Task 2: Shared bench engine pieces

**Files:** moved with `npm run move-files`:

```
tools/galaxy-renderer/src/engine/createRafLoop.ts                          → tools/utils/async/createRafLoop.ts
tools/galaxy-renderer/src/engine/camera/{createOrbitCameraInput,lensShift,
  orbitEye,panAxes}.ts                                                     → tools/utils/camera/
tools/galaxy-renderer/src/engine/timing/{createFrameTimer,
  createPassTimingWindows,createReportThrottle}.ts                         → tools/utils/perf/
```

with the types they read (`ViewPose` and the like → `tools/@types/`). Leave a file where it is if it turns out to carry galaxy-specific constants, and say so in the reply.

- [x] Commit `refactor(tools): the bench's camera, loop and timers are tool helpers`.

### Task 2b: `move-files` follows imports by name

**Files:** `packages/move-files/src/{isRelativeSpecifier,resolveReference,spellReference,findTsReferences,findCssReferences}.ts` as needed, its tests, its README

- [x] Failing test first: moving a file inside `packages/shared/src` rewrites `@cosmomap/shared/src/<old>` in a TypeScript importer, a CSS `composes` and an `import()` type to `@cosmomap/shared/src/<new>`, still by name. Moving it out of the package rewrites the import to a relative path.
- [x] Commit `fix(move-files): imports of the shared package by name`.

### Task 3: The draft volume and the dev endpoint

**review: yes**

**Files:**
- Create: `packages/nebula-workbench/plugin/{nebulaPlugin,runDraftBake}.ts`, `tools/nebulae/{buildNebulaDraft,parseNebulaRecipe,parseNebulaLook}.ts`
- Modify: `tools/nebulae/bakeNebula.ts`, `tools/nebulae/README.md`
- Tests: `packages/nebula-workbench/tests/plugin/nebulaPlugin.test.ts`, `tests/tools/nebulae/parseNebulaRecipe.test.ts`

**Contract:**

```
npm run bake-nebula -- <id> --draft    reads  data/raw/nebulae/cache/<id>/draft/recipe.json
                                       writes data/raw/nebulae/cache/<id>/draft/…  as --finest 2 does,
                                       then sidecar.json, L2.bin, L3.bin (rgba8, r8g8b8a8, x fastest)
```

| Request | Does |
|---|---|
| `GET /api/nebula` | `NebulaListing[]`: ids with a recipe folder, and whether each has a draft |
| `GET /api/nebula/<id>/{recipe,look}` | the committed file |
| `PUT /api/nebula/<id>/{recipe,look}` | parses the whole body, then `writeJsonAtomic`; 400 names the bad field |
| `POST /api/nebula/<id>/bake` | body = a recipe; writes it as the draft's and runs `bake-nebula --draft`; the answer streams its output lines, then `{ "done": true, "fitError": … }` or `{ "error": … }`, one JSON per line |
| `GET /api/nebula/<id>/{draft,cache}/<file>` | a file from a fixed list: `starless.png`, `front.png`, `bake.json`, `sidecar.json`, `L2.bin`, `L3.bin` |

- The body of `plugin/nebulaPlugin.ts` follows `tools/scene-workbench/plugin/outlinePlugin.ts`, with `readJsonBody`, `sendJson`, `writeJsonAtomic`.
- An id matches `^[\w-]+$` **and** is a folder in `data/nebulae`.
- Writes and bakes are refused with 403 unless the socket's remote address is loopback, `Host` is localhost, and `Origin`, when sent, is this server. They take `Content-Type: application/json` only.
- One bake at a time: a second gets 409. Closing the request stops the bake's process.
- `child_process.spawn` with an argument array, never a shell string.

- [x] Tests, over a temporary data folder: `refuses an id that is not a recipe folder` (`../x`, an unknown name) → 404; `refuses a write from another origin` → 403 and the file is unchanged; `a bad recipe leaves the file alone` → 400 and the bytes are the same; `a saved look reads back`.
- [x] Commit `feat(nebula): draft bakes and the workbench's dev endpoint`.

### Task 4: The package, its engine and the look

**Files:**
- Create: `packages/nebula-workbench/{package.json,index.html,vite.config.ts,tsconfig.json,wesl.toml,README.md,probeGpuErrors.ts}`, `src/main.tsx`, `src/state/{createStore,engineBridge,hooks}.ts`, `src/state/slices/{nebula,look,post,ui}Slice.ts`, `src/engine/createNebulaEngine.ts` with its parts, `src/ui/{App,Viewport,ControlsPanel,LookSection,ViewSection,PerfSection}/`, `src/ui/containers/*`, `@types/engine/NebulaEngineHandle.d.ts`, `tests/conventions/nebulaWorkbenchBoundary.test.ts`
- Modify: `tools/utils/io/devPorts.ts` (`nebulaWorkbench: 5950`), `package.json` (`nebula-workbench`, `nebula-workbench:probe`), `tsconfig.json`, `tsconfig.tools.json`, `eslint.config.js`, `vitest.config.ts`, the `tests/conventions/*` that name `packages/mcpm-workbench`, `CLAUDE.md` (one command line)

5950, not 5900 (macOS Screen Sharing) or 6000 (browsers refuse it).

**Contract:**

```ts
type NebulaVolumeChoice = 'shipped' | 'draft';
type NebulaEngineHandle = {
  /** Resolves when the volume is on the GPU; the old one draws until then. */
  readonly setVolume: (id: string, choice: NebulaVolumeChoice) => Promise<void>;
  readonly setLook: (look: NebulaLook) => void;
  readonly setPost: (post: { exposure: number; curve: ToneMapCurve; bloom: number }) => void;
  readonly setView: (view: NebulaView) => void;
  readonly setAutoRotate: (on: boolean) => void;
  /** The image's rectangle on the canvas, CSS px, while the view is `sun`; else null. */
  readonly onImageRect: (listener: (rect: DOMRectReadOnly | null) => void) => () => void;
  readonly dispose: () => void;
};
type NebulaView = 'sun' | 'side' | 'back' | 'close' | { readonly pose: ViewPose };
```

- `shipped` loads through `loadVolumePyramid`, as the Layer's slot does; `draft` uploads the endpoint's rgba8 levels as the same `NebulaVolume`. Neither streams level 0: the bench shows levels 2 and 3, and the README says so.
- It draws with `src/layers/nebulae/march/` (renderer, draw function, uniforms, planner), the over upsample, bloom and compositor the galaxy bench uses. If the Layer's draw function takes something only the app's frame has, narrow its arguments there; do not copy it.
- The mean restarts on a look change, a new volume, a camera move.
- `sun` puts the camera at the Sun's distance with the field of view of the image's height plus 8%. The other views orbit the volume's centre; right-drag pans, the wheel zooms.
- Sliders: `ParamSlider` for exposure, emission scale, extinction scale (0 to 4, step 0.01, double-click resets to the saved value); tone curve and bloom in a "View" section that is not saved.
- "Save look" is enabled when the look differs from the file, and says `Saved` after. It writes `look.json`; the app picks it up on reload.

**Convention tests** (first commit of the package, before the engine and the UI, so each later file is checked as it lands):

- Add the package as a root or row, with an empty `allowed`, to `componentFilePurity`, `componentFolder`, `componentPropsName`, `concernFolderShape`, `constantsFileSuffix` (not `constantFileName`: the two ask opposite suffixes, and that one is the interim rule for the older bench), `filenameMatchesExport`, `noInlineTypes` (`src`, `plugin`, `tests`), `noJsImportSpecifiers`, `oneSymbolPerFile`, `relativeImportsResolve`, `rendererFactoryIsOneCall`, `rendererFileHoldsOnlyFactory`, `rendererNoModuleState`, `renderFolderFunctionKinds`, `storeBoundary` (containers in `src/ui/containers`, root `src/ui/App/App.tsx`) and `typeFilesAreDeclarations`. `docAboveDeclaration` picks packages up by itself.
- A test whose roots are fixed to `src` gains a root; its rule does not change. If a rule cannot apply to a package, name the test in the reply rather than adding an exemption.
- Name files by the rules in `.claude/rules/` from the start. The galaxy bench predates some of them: copy its structure, not its exceptions.

- [x] Boundary test on the pattern of `mcpmWorkbenchBoundary.test.ts`, with an exact list. It also fails on a relative path into `packages/shared`, on an `@cosmomap/shared/…` path that names no file, and when `node_modules/@cosmomap/shared` is not this checkout's `packages/shared` (the message says: run `npm ci`).
- [x] `npm run nebula-workbench:probe` opens the page headless and fails on any WebGPU error, as `galaxy-renderer:probe` does.
- [x] Commits: `feat(nebula-workbench): the package and its engine`, `feat(nebula-workbench): the look`.

### Task 5: Compare with the image

**Files:** `src/ui/{ImageWipe,CompareSection}/`, `src/state/slices/uiSlice.ts`

- A toggle top right, where the galaxy bench has its own: "Compare with image". On, it flies to `sun` and lays the starless image over the canvas at `onImageRect`'s rectangle, clipped at a draggable vertical line. Off, or in any other view, no image.
- The line is a `role="slider"` with arrow keys, 0 to 100%.
- The section shows the bake's own mean colour error per level from `bake.json`, labelled as measured before the tone curve.
- The wipe follows the canvas on resize without a jump.

- [x] Commit `feat(nebula-workbench): a wipe against the telescope image`.

### Task 6: The recipe's depths, and the bake

**Files:** `src/ui/{RecipePanel,DepthMap,LayerList,PointFields,DustSection,LightSection,BakeButton,BakeLog}/`, `src/state/slices/{recipe,bake}Slice.ts`, `src/state/commands/{bakeDraft,saveRecipe}.ts`, `src/utils/recipe/{moveRecipePoint,recipeDepthColour}.ts`
- Tests: `packages/nebula-workbench/tests/state/recipeSlice.test.ts`

- Left panel, collapsible: the starless image with every depth point on it, near points warm and far points cool. A measured layer's points are filled, a modelled layer's are rings; the legend says which is which.
- Pick a layer in the list; click empty image to add a point to it, drag to move, Backspace to delete, and a z slider with a typed value for the picked point, limited to `zRangePc`.
- The layer list shows each layer's `source` text.
- `ParamSlider`s for the dust's peak, half thickness and seed, and for the light's x, y, z.
- "Bake draft" posts the edited recipe, shows the last output line and the elapsed time, then switches the view to the draft. While it runs the button reads "Stop". A failure shows the error line and keeps the old volume.
- Below it: "Coarse bake. Run `bake-nebula -- <id> --finest 0` for the app's volume." with a copy button.
- "Save recipe" and "Revert" act as in the look section. Undo and redo cover recipe edits, one step per drag.

- [x] Test `one drag is one undo step`, `revert gives the saved recipe back`, `a point never leaves the image or zRangePc`.
- [x] Commits: `feat(nebula-workbench): edit the recipe's depths`, `feat(nebula-workbench): bake a draft`.

### Task 7: Checks (controller)

- [x] Same look, app and bench, from the Sun: the shots agree by eye. The mean difference was not measured: the bench takes no pose link.
- [x] One full round in the running bench: move a point, bake, see the change, revert, tune the look, save, revert the file in git.
- [ ] Shots of the look panel, the wipe and the recipe panel, as dash checks.

## Definition of Done

- **Deliverables:** `packages/nebula-workbench`, `npm run nebula-workbench`, its dev endpoint, `bake-nebula --draft`, the shared components, a README.
- **Observable:** `npm run nebula-workbench` opens the Pillars; the look sliders change it live; the wipe shows it against Webb's image; a moved depth point and a bake change the volume.
- **Observable:** saving changes `look.json` or `recipe.json` and nothing else in the repo.
- **Observable:** `npx vitest run tests/conventions` passes with the package in every root list above and no exemption for it.
- **Observable:** the galaxy bench looks as it did.
- **Deferred:** level 0 streaming in the bench, outline and star-list editing, a second nebula.
- On completion the nebula spec moves to `specs/completed/` with this plan.
