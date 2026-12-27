# patches: what a runtime needs

Drawn curves -> netpaint's painter (channels 0..8) -> dust and light quilted from measured patches.
Reference code: `sources.py` (what is cut from), `synth.py` (patches), `light.py` (light). Nothing else makes a drawn galaxy's maps.

## Library

Square 100 pc cells, 7 source galaxies (the list is `SOURCES` in `light.py`),
`public/lut/dustPatches/library.{bin,json}` (1 MB), written by `export.py`.
Each galaxy's lanes come from its JWST column (`<id>/training/`), its light from `<id>/measured/`, and
its arms' course from the fitted curves (`../netpaint/`), all painted with one width law and widths
lent by one galaxy (`sources.py`). Per galaxy, cut to its
usable box: flow angle (u16), signed arm distance (i8), one bit a cell for "may be a block's centre",
one bit for "usable", then one u8 per channel at its own offset. The manifest's `channels` gives each
byte's range: `dust` (square root of the lane pattern), `young` and `old` (light over its own 0.8 kpc
blur; young is log packed to keep the bright clusters) and `colour` (g-r minus its blur). Radius,
`level`, curvature and spline coefficients are derived on load.

What is left out (nuclei, spiked and noisy galaxies, faint outskirts) is decided in `Library` and
`SOURCES`; their comments carry the reasons. A held-out galaxy never enters.

## Per galaxy

1. `geometry_of(channels)`: arm direction within ~0.4 widths of an arm, the median-pitch spiral elsewhere.
2. Blocks of 40 cells, 14 overlap, raster order with a seeded offset; skip blocks wholly off the disc.
3. Candidates: `DRAWN` seeded centres, each at flip 0 and pi; keep the `KEPT` best on every 7th cell.
   The source offset of a target cell: turn by (source direction - target direction), mirror when the
   windings differ, bend by the difference of the curvatures (`warp`).
4. Cost: arm distance, direction, radius, arm level, on-arm level (`mismatch`), squared difference over
   the filled overlap / 0.25, reuse count. Pick at random within 1.08 of the best.
5. Copy dust and young with cubic interpolation, old and colour linearly; join along the minimum-error
   path of the left and top overlaps (`cut`), light channels feathered 2 cells either side of it.
6. pattern = v^2 / its mean.
7. `dust(channels, pattern, radiusKpc)`. Envelope = measured radial profile x the crude dust's arms
   (blurred 8.5 cells, raised per r/R ring to the power that gives the wanted quartile ratio) x the
   painted lanes narrower than that. Lane = pattern + floor(r/R); between the arms it is averaged
   0.3 kpc each way along the flow, so flecks fade and streaks stay. Its contrast to the ring mean is
   scaled by r/R, full inside, nearly none outward between arms. dust = envelope x lane, with each
   ring's arm and between-arm means held to the envelope's; then the tail over the disc's mean is
   squeezed under what measured documents hold by r/R; mean 1 inside 0.7 R. Tables `AT, PROFILE,
CONTRAST, FLOOR, ARM_LANES, BETWEEN_LANES, KNEE, CEILING`.

Nothing is averaged across patches.

## Light (`light.compose`)

The painted picture owns everything wider than 0.4 kpc. Young and old = painted, blurred (4 cells), x the copied
detail, old at 0.35 of its contrast between arms; each ring's arm cells and other cells are then held to the painted means. Colour = blurred
painted g-r + copied offset, then shifted so each ring's arm and between means are the seven sources'
g-r about their own light-weighted g-r; the map's zero is the galaxy's `disc.gr`. Young between the arms keeps 0.15 of its ring's mean. HII knots are not
copied: `dustPatchesKnotsOnYoung` moves the painted ones onto the brightest young cells near them.

## Reference case (`reference/`)

`reference.f32` little-endian float32, `reference.json` gives each array's shape and offset (in floats).
In: the library fields of one galaxy, its `sourceWind`, the target `channels` (9, 64, 64), the painted
`input` (64, 64, 8), and `picks`, per block `(top, left, galaxy, x, y, flip)` with `top`, `left` in the
canvas padded by one block. Out: `pattern` and `dust` (steps 1, 3, 5, 6, 7), `detail.*` (the copied
light channels) and `light.*` (`compose`). A port replaying the picks should match to about 1e-3 (cubic
interpolation: scipy `map_coordinates`, order 3, mirrored; the bilinear shortcut will not match).

The search (steps 3 and 4) has no reference: its random stream is numpy's.

## The browser port

`src/layers/milkyWay/field/dustPatches/`, `generateDrawnMaps(renderer, painter, request, {coarse}) -> maps`. It differs from
steps 1-7 in: 1500 centres and 100 kept; the reuse cost is
counted from the picks of earlier waves (blocks in common, not a tally per source cell); blocks in waves of `column + 2 row` (the same
overlaps as raster order); a block is seeded by its place. `replay/run.ts` checks the GPU against `reference/`.
