# Galaxy bench state on redux-saga

Owner ruling (2026-12-28): move it to sagas, as its own piece of work in its own PR.

**Problem.** `tools/galaxy-renderer` has RTK slices but no saga middleware, unlike the app and `packages/mcpm-workbench` ([ADR 0008](../adrs/0008-effects-layer-vehicle.md)). Its effects live in two hand-written places:

- `src/state/engineBridge.ts`: a `store.subscribe` diff over a hand-kept `prev`, calling the engine's setters. Connected and disconnected from `src/ui/App/App.tsx:58`.
- `src/state/runCompareFit.ts`: the auto-fit as an async function that takes the store. It subscribes for `compare.stopRequested`, dispatches progress, and restores auto-rotate in a `finally`. Called from `src/ui/ComparePanel/ComparePanel.tsx:72`.

`docs/superpowers/specs/2026-12-27-nebula-volumes-design.md` told the nebula bench to copy this bench, so the pattern spread once already.

**Model.** `packages/mcpm-workbench/src/store/` (`createWorkbenchStore`, `rootSaga`, `sagaContextRegistered`) and `src/state/<concern>/watchXSaga.ts`. The nebula bench is making the same move on branch `nebula-bench-sagas`, which replaces an almost identical `engineBridge.ts`: read it first.

**Target.**
1. Store factory with saga middleware; the engine handle reaches sagas through saga context, never the store.
2. The engine setters become sagas. An engine that arrives late still gets the whole current state.
3. The fit becomes a saga started by an action and ended by a stop action. A failure sets the note and leaves the root saga alive.
4. Components only select and dispatch: `useAppStore` leaves `src/ui/`, `engineBridge.ts` and `runCompareFit.ts` are deleted.

**Keep as is.**
- `paramsForEngine` / `extrasForEngine` / `withoutDustCloud` patch the outgoing copy, never the stored params.
- `galaxy` is still sent to the engine during a fit; the header of `engineBridge.ts` says why.
- A stop pressed while the photo loads still stops the fit; auto-rotate returns to what the store says at the end, not at the start.

**Tests.** Port `tests/tools/galaxy-renderer/src/state/{engineBridge,runCompareFit}.test.ts` to the real store with its sagas and a fake engine.
