# ADR 0019 — One milkyWay Layer With Galaxy Models Inside

- **Status:** Accepted
- **Date:** 2026-12-28
- **Decision-makers:** Alexander Rulkens (with Claude)
- **Supersedes:** —
- **Superseded by:** —
- **Related:** plan `docs/superpowers/plans/completed/2026-12-28-galaxy-models.md` · shape
  `src/layers/milkyWay/models/README.md`

## Context

The Milky Way can be drawn as point sprites or as an analytic field, and the two had grown as
parallel sets of passes, computes and gates with different shapes. The same drawing is also
driven by the galaxy workbench, which runs no Layers.

## Decision

One milkyWay Layer with one planner, one encode compute and one composite pass. Each way of
drawing is a `GalaxyModel` inside it, driven through `sync`, `release` and a per-frame
`GalaxyFrame`.

A Layer per model was rejected:

- the workbench runs no Layers, so it could not drive a model;
- there is one Milky Way, with one label, pick, card and switch, which two Layers would have to
  share;
- a Layer is made once at boot, while a model can be made per galaxy.

## Consequences

- Adding a model adds no frame row.
- A model states what it needs of a view (`GalaxyView`) and reads nothing else of the frame.
- Drawing many galaxies with shared passes is a later change inside a model, not to the Layer.
