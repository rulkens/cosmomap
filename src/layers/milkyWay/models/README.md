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
| `passes/`, `computes/`, `utils/` | the Layer's one composite and encode rows, and their gates |

A model imports `splats/`, `build/` and `@types/`, never another model
(`tests/conventions/galaxyModelBoundary.test.ts`). Only `../create.ts`, `../layer.ts` and the
workbench (`tools/galaxy-renderer`) name one.

## Adding a model

1. A folder here with a `create<Name>Model.ts` returning a `GalaxyModel`.
2. Its name in `GalaxyModelName`, and the `renderer` value that picks it
   (`state/milkyWay/selectors.ts`).
3. In `create.ts`: the model with the settings its tuning is read from, and what the asset row
   loads for it (`'off'` if it has no CPU build).
4. In `layer.ts`: its target rows, wrapped in `rowsWhileModel`.
