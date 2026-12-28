# Landing the galaxy branch

Branch `galaxy-landing` against `origin/main` `4464b47f2`. Done check:
[architecture plan](2026-12-22-galaxy-model-architecture.md#done-check-2026-12-23).
Counts are files and added / removed lines.

## The PRs, in order

Checked by applying each step's files to a copy of `origin/main` and running `typecheck:fast`.

| # | Holds | Code | Tests | Data | Docs | Needs | A user sees |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | #1256, the trace tool (its own branch) | 306 files, +9299 / -1381 | 28, +1463 | 12, +3219 | 2, +174 | nothing | nothing in the app; a trace view in the curator |
| 2 | Compositor dither, one line | 1, +3 | none | none | none | nothing | less banding; about half of all pixels move 1 level |
| 3 | The engine and its workbench | 1009, +28791 / -3267 | 129, +5798 / -927 | 11, +317 | 3, +79 | 1 | nothing in the app; Map, Field, Sprites in the workbench |
| 4 | The pipeline: `tools/galaxy-dust`, seeds | 178, +16301 | 18, +736 | 35, +11201 | 6, +330 | 3 | nothing |
| 5 | Specs, research notes, measurement READMEs | 4, +46 / -52 | 2, -47 | 143, +146 | 14, +2954 | 3 | nothing |

PR 1's counts are what our older copy of the trace branch holds, not the PR's own.

- Step 1 is green (it is our copy of those files); step 2 is green on top of it.
- Step 3 is green for types. Step 4 is green for types on top of 3.
- Step 3's tests: 14,243 pass, 7 fail, each on a file that sits in another step. Move with them:
  the four allow rows in `constantsFileSuffix` (into 3), the website's command-line page (split
  its rows between 3 and 4) and `sampleCurveParity` (into 4, with its Python file).
- Step 5 was not typechecked alone. Its 4 code files must ride with whichever step they serve.

### Why step 3 is one PR

It is too big to review as one diff, and it does not split by folder:

- the engine without the workbench fails in `createGalaxyEngine`, `createGalaxyModel` and others:
  both sides of one API changed together;
- new files alone (nets, guides, document) fail on 14 to 38 type errors, through changed shader
  layouts and shared types.

Splitting it means writing shims for the old workbench, which is code to delete again. Instead:
review it in four passes, one PR description section each.

1. `src/services/gpu/shaders/`, `src/layers/milkyWay/field/{dustNet,dustPatches,drawnArms}`: the GPU work.
2. `src/layers/milkyWay/{document,field/mapModel}`, `src/utils/galaxy`: the model and its maps.
3. The changes to files already on `main` (Field and Sprites must draw as before).
4. `tools/galaxy-renderer`: the workbench, mostly moves and UI.

## First step after #1256 lands

Merge `main` into the branch. Some 20 shared files differ and conflict, among them
`curveSegment.ts`, `splitCurve.ts`, `curveLimits.constants.ts`, `GalaxyArmCurve.d.ts`,
`rawDataRegistry.ts`, `dataSourceNotes.ts`, `ATTRIBUTIONS.md` and curator files. Take the trace
branch's version; it is newer. Then recount this table.

## Should not land

Checked by reading what imports or reads each file; no rebuild was run. Nothing is deleted:
the owner decides. Paths are under `tools/galaxy-dust/`.

**Nothing consumes these** (about 1,400 lines):

| Files | Lines | What it is |
| --- | --- | --- |
| `fitReferenceGalaxy.ts`, `compareReferenceGalaxy.ts`, `@types/ReferenceFitJob.d.ts` | 414, 198, 40 | write a preset format nothing opens |
| `patches/replay/` (`index.html`, `referenceCase.ts`, `replay.ts`, `run.ts`, `spiralInput.ts`) | 6, 101, 129, 19, 39 | hand-run GPU parity check |
| `fitArms/scoreArmFit.py`, `fitArms/drawArmFit.py` | 140, 92 | scores and pictures of a fit |
| `laneTargets/laneControl.py` | 111 | hand-run check of the lane measure |
| `youngArmOffsets.py` | 105 | one-off study |

**These rebuild a committed asset, so they stay** unless the asset's source may be lost:

| Asset | Rebuilt by | Lines | From this branch alone? |
| --- | --- | --- | --- |
| `public/lut/dustPatches/library.{bin,json}` | `patches/`, `netpaint/arm_fits.py`, `harvestGalaxyTraining.py` | | yes, with fetched maps |
| `public/lut/drawnArms/templates.json` | `netpaint/{export_templates,arm_fits}.py` | | yes, from the committed fits |
| `public/lut/dustNet.bin` | `dustNet/`, `probeDustNet.ts` | 584 | yes, with fetched maps |
| `galaxyDonors.json` | `writeGalaxyDonors.ts`, `donors/` | a few KB | no |
| `galaxyIrregulars.bin` | `donors/prepareGalaxyIrregulars.py` | 101 | yes, with fetched maps |
| `armNet.f16.bin`, `nodeModel.json` | `tools/arm-tracer-training/` | 1,351 | yes |

- `tools/galaxy-truth` (606 lines) and `galaxy_truth.seed.json` are an optional input of the arm
  net's training. Cut them only if it will not be retrained on human truth.
- Also stay: `laneTargets/{laneTargets,laneMeasure}.py` (run by `fullExtent/buildSharpDust.py`),
  `data/seeds/galaxy_wide_dust.seed.json` (the input of `fullExtent/`),
  `patches/reference.py` and `patches/reference/` (two tests read it).
- Keep every writer the assembler's measurement files come from (`docs/DATA.md`).

`public/lut/dustPatches/library.bin` (974 kB) is a binary in git, changed in 4 commits: squash, so
only one copy enters history. `dustNet.bin` (94 kB) and `drawnArms/templates.json` (17 kB) land
with step 3.

## Where the measured documents live

Today: `data/raw/galaxy-dust/documents/` (git-ignored, 35 MB, 12.8 MB gzipped) in the effort
worktree. The dev-only workbench lists them; the deployed build holds none, and the app loads none.

- **Now, before that worktree is removed:** copy `data/raw/galaxy-dust/` (2.3 GB) to the main
  checkout. Removing a worktree deletes it.
- **When the app is to load them** (later, not in these PRs): a `public/data/` family,
  `galaxy-document/v6/<id>.json`, one row in `tools/deploy/r2/dataFamilies.ts` with
  `gzipOnWire: true`, hashed by the data manifest, fetched on selection. The assembler stays the
  only writer. The owner runs `npm run sync-r2-secure`; see `docs/DEPLOY.md`.

## Owner decisions

- **Dither (step 2).** Keep it as its own PR, or drop it. It is why "the Milky Way is unchanged"
  is not literally 0 pixels.
- **Step 3's size.** One large PR, or pay for shims to split it.

## Left over

- `MapQuality.lightMapSize`: being wired on `galaxy-photo-rebuild`.
- `copyCurve.ts` has only tests until the editor gets Copy.
