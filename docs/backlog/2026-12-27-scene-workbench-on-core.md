# Scene workbench on the engine core

**Readiness:** `needs-design`.

`tools/scene-workbench` runs its own camera, frame loop, render targets and store. The plan was to
rebuild it on the engine core, with LiDAR as a Layer and splats as a second one. It is step (g) of
the [layer composition spec](../superpowers/specs/completed/2026-09-09-layer-composition-design.md),
described in its §8.

Checked on 2026-12-27: the workbench imports nothing from `src/layers/`, `src/services/engine/` or
`src/compositions/`. It does share core GPU helpers, math utils, types and a UI component.

The file list in §8 is from September and needs a fresh survey. This also depends on a second
composition being possible, see [the galaxies-only engine](2026-12-27-galaxies-only-engine.md).
