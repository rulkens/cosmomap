# A galaxies-only engine

**Readiness:** `needs-design`.

A second composition today means swapping the `src/compositions/app*.ts` files at build time,
because registries are chosen by import. The layer composition spec wanted a committed
galaxies-only composition as a compile gate, so `tsc` fails when core is coupled to a Layer again.

Sources:

- [Spec §7](../superpowers/specs/completed/2026-09-09-layer-composition-design.md).
- [ADR 0016](../adrs/0016-body-content-rides-layer-rows.md), "Not decided here".

Found by the 2026-11-23 spike and still true on 2026-12-27:

- `checkFrameOrder` and `runPlanSteps` throw on a `plan` row in `FRAME_ORDER` whose planner's
  Layer is absent. Passes and computes of an absent Layer are simply skipped.
- `checkFrameOrder` reads a capture step's target from `APP_CUBEMAP_CAPTURE_REGISTRY`, not from the
  composition it is checking. That registry imports the black holes Layer's rows directly.

To design: how a composition hands its registries to core, and what a `plan` row does when its
Layer is absent.
