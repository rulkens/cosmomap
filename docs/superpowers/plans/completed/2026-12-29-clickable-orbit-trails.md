# Clickable orbit trails

**Goal.** Hover and click on an orbit trail act on the body it belongs to; the hovered and the selected trail brighten.
**Spec.** [clickable-orbit-trails-design](../../specs/completed/2026-12-29-clickable-orbit-trails-design.md)

**Constraints**
- `pickIds` is the only approved Layer contract change. Any other new or widened `Layer`, `LayerGuides` or
  `ContentPass` member: STOP and report.
- The visual trail does not change except for the highlight gain: same shader output, same instance record.
- `.claude/rules/renderers.md` and the `renderer` skill's "Add a pick twin"; `wesl-shaders` before any `.wesl` edit.

## Task 1: the Layers hand over pick ids, and one function lists the shown trails

**Files:** `src/@types/engine/layer/OrbitTrailGroup.d.ts`, `src/layers/body/layer.ts`, `src/layers/starCatalog/layer.ts`,
one small builder per Layer under its own `utils/`, `src/@types/rendering/orbitTrailRenderer/VisibleOrbitTrail.d.ts` (new),
`src/services/engine/frame/visibleOrbitTrails.ts` (new), `src/services/engine/frame/passes/orbitTrailsPass.ts`,
tests that build a trail group.

```ts
export type OrbitTrailGroup = {
  readonly show: ShowKey;
  readonly rows: readonly OrbitalElements[];
  /** The packed pick id each row's trail stamps: its body's own, so a trail picks what its body does. */
  readonly pickIds: ReadonlyMap<SceneBodyId, number>;
  readonly selectedOnly?: readonly SceneBodyId[];
};
export type VisibleOrbitTrail = OrbitTrail & { readonly pickId: number };
export function visibleOrbitTrails(state: PassState, ctx: FrameView): VisibleOrbitTrail[];
```

- `visibleOrbitTrails` is the loop now inside `orbitTrailsPass.draw` (group fade, `selectedOnly`, anchoring on the
  snapshot position), moved, not copied.
- Body Layer: `sceneBodyPickId` with `bodyCodeOf(runtime.pickCodes)`. Star Layer: `packPickWord` of the `sStar` code
  and the star's index in its seed table (`SEEDED_STAR_CATALOGS.sStar`, through `seedIndexOfBody`).
- [x] Test, per Layer: every trail row has a pick id, and the Layer's own selection row resolves it (through
      `unpackPick`) back to that body.

## Task 2: the trail pick

**review: yes**

**Files:** `src/services/gpu/shaders/bodies/orbitTrail/{io,vertex,fragment}.wesl` (split pick stages into their own files
where that reads better), `src/services/gpu/shaders/lib/pickDepthBands.wesl`, the comment on the bands in
`starCatalog/vertex.wesl`; new `orbitTrailPickRenderer`, its pipeline, layouts, columns, `drawOrbitTrailPicks` and types
beside the visual ones in `src/services/gpu/renderers/bodies/`; `gpuHandleRegistry.ts`, `EngineGpuHandles.d.ts`,
`engine.ts`; `orbitTrailsPass.ts`; constants in `src/data/bodies/orbitTrailConstants.ts`; `docs/RENDERER.md` (one line on
the orbit-trail bullet).

| Pick instance input | Location | Type | Value |
|---|---|---|---|
| the visual `OrbitInstance` | 1..12 | unchanged | `writeOrbitTrailRecord` |
| `pickId` | 13 | `u32` | `VisibleOrbitTrail.pickId` |
| `pickPx` | 14 | `vec2<f32>` | half width px (`6 * ctx.dpr`), max reach px (`4 * hypot(ctx.canvasSize)`) |

- Vertex: the visual and the pick entry share one ribbon function that takes the half stroke and the max reach. The
  visual passes `STROKE_PX` and `4 * length(viewportPx)`, as today.
- Fragment: both entries share one conic function (back-projection, distance, horizon rejection) that takes the half
  width. The pick discards where `trailClearance` is below 0.5, writes `pickId`, and writes
  `frag_depth = PICK_BAND_ORBIT_TRAIL_EPS * (1 + 0.25 * (1 - dist / halfWidth))`.
- Bands: `PICK_BAND_SCENE_STAR_EPS` 1.5e-4, `PICK_BAND_ORBIT_TRAIL_EPS` 1.0e-4; the table in the file header follows.
- Pipeline: `r32uint`, no blend, `pickDepthFormat(NEAR0)`, depth write on, `resolveDepthCompare('nearer', ...)`.
- Row: `drawPick` reads `visibleOrbitTrails`, skips trails drawn below alpha 0.1 (`TRAIL_PICK_MIN_FADE`), and uses
  `orbitTrailView(view, null, ctx, state)`: `slabVp` is the cropped f64 `view.slab.vp`.
- [x] Test (`pickDepthBands.order`): the trail's whole band lies above the survey stars' top (1.9 x their eps) and below
      the scene stars.
- [x] Test (`orbitTrailsPass`): under a 1x1 windowed view the packed reach comes from the canvas, the half width from
      `dpr`, and each row carries its own body's id; a group at fade 0.05 stamps nothing.

## Task 3: the hovered and the selected trail brighten

**Files:** `src/services/engine/frame/passes/orbitTrailsPass.ts`,
`src/utils/animation/stepTrailHighlights.ts`, `src/data/bodies/orbitTrailConstants.ts`.

- `runFrame` steps `state.trailHighlights` toward the pick ids of `state.selection.hover` and `.select`, in over
  100 ms and out over 200 ms; the pass scales a trail's colour by up to `HIGHLIGHTED_TRAIL_GAIN` (2.5; the owner
  judges it live).
- [x] Test: only the highlighted body's colour is scaled, by its blend.

## Definition of Done

- Hovering Jupiter's trail away from Jupiter shows Jupiter's card and brightens that trail; a click selects Jupiter.
- The same at the galactic centre for an S-star's trail.
- A curved stretch of a trail, not only a straight one, answers in a real 1x1 pick, checked in the running app.
- A click on empty sky between trails still deselects; a planet, star or caption on top of a trail still wins.
- With "Planet orbits" switched off, the same spots pick nothing.
- Deferred: Voyager trails, satellite and asteroid orbits, touch target size, and the close-up fade
  ([backlog](../../../backlog/2026-12-29-orbit-trail-close-up-fade.md)).

## As built, beyond the tasks

- **Star discs.** A resolved star's sphere wrote true depth, which could sit under the trail band, so a trail took
  clicks on the Sun. Star spheres now pick through `fsPickStar`, floored to the scene-star band; body spheres keep true
  depth, or a rover would lose to the planet under it.
- **Press.** The hover used to end on pointer down, which dimmed the trail during a click. It now ends on the move that
  crosses the tap slop (`recognize`, `inputSlice`), for everything hoverable.
- **Known limit.** Near the tips of an almost edge-on orbit the hit area is narrower than 6 px either side.
