# A per-body slab declaration on `LayerBody`

**Readiness:** `needs-design`. Needs a consented `LayerBody` contract addition.

## Problem

Core assumes that every planet or mesh body draws on a `'body'` slab, and nothing declares it per
body. A planet body without a slab row would be drawn by neither a slab nor NEAR0.
Trigger: a planet body without a slab row.

## Current state

- `near0SphereBodies` (`src/services/engine/frame/near0SphereBodies.ts`) drops every resolved body in
  `bodySlabRosterIds` from NEAR0's spheres, so a body that draws on a slab is not drawn twice.
- `bodySlabRosterIds` (`src/services/engine/frame/bodySlabRosterIds.ts`) builds that set from
  `SCENE_PLANETS` (`APP_BODY_REGISTRY` filtered by `isPlanetBody`) and the frame's present mesh
  bodies, so the list itself is derived from the Layers' body rows. The rule is what is implicit. It
  does not read `state.slabRows` on purpose: any Layer's slab row, whatever sits at its anchor, would
  then suppress a NEAR0 sphere.
- The body Layer builds its rows from `SCENE_EARTH` and `SCENE_PLANETS`
  (`src/layers/body/slabs/present/bodySlabRows.ts`).

## Idea

A body declares its own slab on `LayerBody`; the roster is then the fold of those declarations, and
the rows come from the same fold. `near0SphereBodies` follows without a second list.

## Caveat: the Sgr A* lens anchor

blackHoles' row is anchored on a place, not a body (`blackHoleAnchorId`, a `PlaceId`: the Galactic
Centre, `src/layers/blackHoles/markers/present/blackHoleSlabRow.ts`), and its `hosts` line is `lens`, not a body
draw. A roster derived from `slabRows` anchors would catch it; the declaration must stay per body, and
the lens row must remain a Layer `slabs` row with no body behind it.

J13 in the [layer-migration survey](2026-10-29-layer-migration-leftovers.md) refines this: the rule to replace lives in `bodySlabRosterIds` (`SCENE_PLANETS` + mesh bodies).
