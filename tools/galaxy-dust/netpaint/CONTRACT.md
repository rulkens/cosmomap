# netpaint: the painter of drawn arms

Curves -> crude maps, in plain code. The runtime quilts measured patches over them (`../patches/`).
The painter is `src/layers/milkyWay/field/drawnArms/`; this folder holds what it borrows from fitted galaxies.

## Files (`public/lut/drawnArms/`)

- `templates.json`: what a galaxy with no photo borrows; `export_templates.py` writes it.

The painter runs on the GPU (`shaders/milkyWay/drawnArms/paintPicture.wesl`); `../probePaintedPicture.ts` holds it to
`paintedReference.json` here, and checks what the maps made from a picture keep of it.

## Fitted descriptions (`data/seeds/galaxy_arm_fits.seed.json`)

Eight measured galaxies, each description fitted to its face-on maps by an optimiser run once
(2026-12-23). The optimiser is not in the tree, so these numbers are the source: nothing refits them.
`radiusKpc` is the radius at 1 of the fit's frame; `curves` the arms as `[angle, radius]` nodes in it;
then the description's numbers: those below, and `du`, `pc`, `blob` and a seven-number `bar` of a photo
painter since removed. `arm_fits.py` reads them.
The patch library takes the arms' course and widths from the same file (`../patches/`).

## Grid

Square, face-on, over -1..1; disc outer radius = 1. Cell centres `(i + 0.5) * 2 / side - 1`; row = disc y (down),
column = disc x. Cells with r >= 0.995 are zero in every input. Arrays are (channel, row, column).
`kpc` is the radius at 1: for light, the whole visible disc (m51 14, ngc1300 24, ngc4535 25), where curve radii are
also measured. The channel `ln(r*kpc)/3` uses r clamped at 0.02.

## Painter input (`describeArms`, then `packPainting`)

From each `GalaxyArmCurve`: `nodes[].angle`, `.radius`, `.width` (FWHM), `kind` ('arm' is a main arm; every
other kind is painted as a spur), `.contrast` (see "With no photo"). `significance`, `parent`, `id`, `look` are not used.
`splineKnots` resamples nodes to knots every 0.16 in (ln r, angle): `a` angle, `u` ln r, `lw` ln width
(clipped 0.008..0.25). The description then holds, beside the knots:

- per arm, per knot: `dw` (ln width), `ay`, `ao`, `ad` (young, old, dust strength), `off` (dust inward, arm widths).
- per galaxy: `py`, `po`, `pd` (16 radial knots, even in ln r from 0.02 to 1), `kc`, `lop` (3x16x4), `end` (7), and
  `bar` (barred only): angle, half length, width over length.

## The app's rules

`drawnArms/utils/describeArms.ts`; numbers in `drawnArms.constants.ts`.

- `pd lop end` from one entry of `templates.json`, the radial profiles stretched so that `end[0]` lies at 0.78
  of the radius; halve `lop`. The arms' own sums do not fade with the disc's end.
- `py`, `po`: an exponential disc (scale length 0.3 and 0.23 of the radius, medians of the measured maps) with half
  of the template profile's departure from its local mean on it, and the template's area mean.
- Arm light: arm over interarm (young and old, at r 0.25 0.45 0.65; `DRAWN_ARMS_ARM_*`), scaled by the drawn
  `contrast` over 1.48 and by a lognormal wander along the arm (`DRAWN_ARMS_ALONG_*`); painted 1.07 (young) and
  1.42 (old) curve widths wide. Each ring's arms are divided by their ring mean, so the interarm darkens. Colour is
  `DRAWN_ARMS_GR` by radius - 0.08 x the arm's weight.
- `ad off dw` are a template arm's; `off dw` wander knot to knot, `ad` follows the arm's light.
- Barred: inside the bar (half length) young light is 0.05 of the disc's except at its ends and in a nuclear ring at
  0.1 of the half length; g-r is 0.14 over the disc's.
