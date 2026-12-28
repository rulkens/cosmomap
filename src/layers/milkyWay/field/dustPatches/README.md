# `dustPatches/`: maps for a galaxy drawn from its arms

Nothing calls this yet; the Map model will.

**In:** a `Galaxy` with arm curves and no measured picture. Its maps are invented, or ring-only (one
column wide), which then fixes the amounts by radius. **Out:** `GeneratedMaps`: `dust`, `old`,
`young`, `lineLight` and `colour` on a square grid, with `regions` (HII knots) and `edge`.

## Steps

Shaders are in `src/services/gpu/shaders/milkyWay/`; other paths are relative to `field/`.

| step    | run by                                                                                                | shader                    |
| ------- | ----------------------------------------------------------------------------------------------------- | ------------------------- |
| request | `drawnArms/utils/drawnArmsRequestOf`; null for a galaxy that needs no maps                            |                           |
| painter | `drawnArms/utils/describeArms`, `drawnArms/paint/packPainting`, `drawnArms/render/encode/encodePaint` | `drawnArms/paintPicture`  |
| flow    | `dustPatches/render/encode/encodeFlow`                                                                | `dustPatches/flow`        |
| quilt   | `dustPatches/render/jobs/runDustPatches`: measured patches laid in waves                              | `dustPatches/dustPatches` |
| detail  | `dustPatches/render/encode/encodeDetail`                                                              | `dustPatches/detail`      |
| amounts | `dustPatches/render/encode/encodeAmounts`: the dust                                                   | `dustPatches/amounts`     |
| light   | `dustPatches/render/encode/encodeLight`: young, old, colour                                           | `dustPatches/light`       |
| codes   | `dustPatches/render/encode/encodeDrawnCodes`                                                          | `dustPatches/drawnMaps`   |
| maps    | task `drawnMaps` (`dustPatches/drawnMaps/drawnMapsOf`): read-back and knots                           |                           |

Amounts and light share `hold`; several steps share `blur` and `ringSums`.
`dustPatches/render/jobs/generateDrawnMaps` runs painter to maps. With `coarse` 2 it makes a draft:
half the side, no flow or quilt, a flat pattern.

## Calling it

- `createDrawnArmsRenderer` and `createDustPatchesRenderer` make the two renderers.
- `generateDrawnMaps(patches, painter, request, { coarse })` makes the maps.
- `createPatchGenerator(draft, finish, onLanded)` answers with a draft and finishes later.

## Files in `public/lut/`

- `dustPatches/library.bin`, `library.json`: the measured patches and their manifest.
- `drawnArms/templates.json`: what the painter borrows from fitted galaxies.
- `dustNet.bin`: the dust network's weights.

## The dust network (`dustNet/`)

It is separate: it refines a coarse polar dust map into the ISM map's column. Task `dustNetInputs`
readies the map, `buildDustColumn` builds the column and `dispatchDustNetWrite` writes it.
The network is skipped for an empty map, for a polar map over half the column's width or height,
and for a square map, so it never runs on the dust made here.
