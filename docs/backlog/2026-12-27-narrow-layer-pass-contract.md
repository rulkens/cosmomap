# Narrow what a Layer pass is handed

**Readiness:** `needs-design`.

One `ContentPass` type and one `PassState`
(`src/@types/engine/frame/PassState.d.ts`, 11 `EngineState` fields) serve two kinds of pass:

- Core passes (`src/services/engine/frame/passes/`) take their handles from `state.gpu`.
- Layer passes close over their own runtime, so most of `PassState` is wider than they need.

Layer passes still reach two core renderers through it:

- `state.gpu.bodyPickRenderer`, for example `src/layers/body/earth/passes/earthPass.ts` and
  `src/layers/starCatalog/resolvedStars/passes/starSpheresPass.ts`.
- `state.gpu.meshBodyRenderer`, in `src/layers/missions/` and
  `src/layers/body/surfaceTiles/patch/passes/surfaceTilesPass.ts`.

Each body pick draw also carries a hand-built `callKey` string that names its GPU buffer
(`src/@types/rendering/bodyPickRenderer/`).

Open choices, in order:

1. How a Layer pass gets the pick renderer.
2. Then: a narrower state type for Layer passes only, or core passes becoming closures too.
