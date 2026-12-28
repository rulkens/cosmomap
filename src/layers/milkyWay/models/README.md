# `models/` — the ways to draw the galaxy

A model is a `GalaxyModel<Tuning>` (`@types/`): pipelines made once, plus one galaxy's state.

- `sync(tuning, eye)`, once a frame while it is on: build what is missing; say `pending` and the
  `GalaxyFrame` to draw, or `null`.
- `release()`: let go of what one galaxy holds. Called every frame it is off, so it must be cheap.
- `frame.encode(encoder, view)` fills the model's own targets and clears them itself.
- `frame.composite(pass, view, add)` adds them to the picture through the caller's `add`.

`view` (`GalaxyView`) is everything about one view of the galaxy. The caller states it; the model
reads nothing else of the frame.

| folder                           | holds                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| `sprites/`, `field/`             | one model each                                             |
| `build/`                         | what a model with a CPU build uses (worker, stage runner)  |
| `data/`                          | names the Layer's rows share                               |
| `passes/`, `computes/`, `utils/` | the Layer's one composite and encode rows, and their gates |

A model imports `splats/`, `build/` and `@types/`, never another model
(`tests/conventions/galaxyModelBoundary.test.ts`). Only `../create.ts`, `../layer.ts` and the
workbench (`tools/galaxy-renderer`) build or pick one; `../tuning/ui/MilkyWayTuningSection.tsx`
(each model's sliders) and `../state/milkyWay/selectors.ts` also name them.

## Adding a model

1. A folder here with a `create<Name>Model.ts` returning a `GalaxyModel`.
2. Its name in `GalaxyModelName`, and the `renderer` value that picks it
   (`state/milkyWay/selectors.ts`).
3. In `create.ts`: the model with the settings its tuning is read from. In
   `utils/modelAssetRequestOf.ts`: `'off'`. The Layer has one loading slot, Field's: a second model
   with a CPU build first needs that slot to be the Layer's (two rows may not gate one identity).
4. In `layer.ts`: its target rows, wrapped in `rowsWhileModel`.
