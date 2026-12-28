# Galaxy dust fidelity: match a galaxy image, generate its dust, draw it in 3D

Owner's ask (2026-12-22): matching and generation code in the galaxy renderer that comes as close as
possible to reference dust maps, on all scales, at current frame cost, for any galaxy image.

## Measured starting point (2026-12-22, workbench, M-series Mac)

The reference image was substituted for the simulated ISM map and drawn by the unmodified renderer.
Correlation with the reference per band; band sigma in % of disc radius.

| What | 0.16 | 0.31 | 0.62 | 1.24 | 2.49 | 4.98 |
| --- | --- | --- | --- | --- | --- | --- |
| through the 1536x512 polar grid only | .93 | .98 | 1.0 | 1.0 | 1.0 | 1.0 |
| + today's 6500 splats | .19 | .30 | .43 | .49 | .50 | .49 |
| + 40000 splats (2.4 -> 4.0 ms frame) | .29 | .45 | .65 | .76 | .79 | .83 |

(Row 1 is the "glow" reference; the M51 map reads .78/.94/.99 there.) The grid is nearly good enough.
The splat reconstruction loses most of the structure, so no generator work can show before the renderer
reads the map itself. The simulated map also lacks fine filaments: it has smooth arms and a faint curl field.

## Design

1. **Column map is the contract.** Dust is one column-density map on the existing log-polar grid. Two
   producers: *generated* (the fluid, forced by a structure description) and *measured* (extracted from an
   image). The renderer cannot tell them apart.
2. **Map-read 3D layer.** The dust pass integrates each ray through a layer of finite thickness:
   density = column(x,z) x S(x,y,z). `S` is a coarse 3D shape (about 64x64x32 pc cells) whose vertical
   integral is one in every column, so the face-on column is exact whatever `S` is. Taps lie inside the layer
   only. It fills the same four depth slices, so every consumer is unchanged. It must hold face-on, edge-on
   and with the eye inside the disc.
   One vertical profile instead of `S` was tested on the Edenhofer 3D map and rejected: structure correlation
   edge-on .30 against .91, and clouds become vertical curtains from inside the disc
   ([measurements](../../research/galaxy-dust-structure.md)). Galaxies without a 3D map need a generated `S`.
3. **Structure description.** Arms and spurs as ordered nodes (unwrapped angle, radius, width, contrast) in
   the deprojected disc plane, with a significance per curve. It forces the generator in place of ideal log spirals.
4. **Score.** Per band: correlation (measured maps) and contrast ratio (generated maps); column PDF; filament
   width, length and connectivity. Two halves of one reference give the noise floor.
5. **Database.** Per galaxy: source, licence, centre, inclination, position angle, distance, extracted dust
   map, structure description. Images stay out of git; the fetch recipe and metadata are in it.

6. **Data model.** The owner allows any change to the galaxy data model that reflects arms, dust, spurs and
   HII regions more accurately (2026-12-22). One structure description should feed every tier, so arms,
   dust lanes, spurs and HII regions agree in position. Half-renames and two models side by side are not a result.

7. **Every scale, with LOD.** The dust must read as real dust from a galaxy a few pixels wide down to a camera
   inside the disc, beside a cloud (owner, 2026-12-22). Detail is always baked, never per-frame noise.

   | View | Dust source | Cost control |
   | --- | --- | --- |
   | galaxy small on screen | high mips of the map | one or two taps; no layer pass below a few pixels |
   | whole disc | full map | mip from pixel footprint and tap spacing |
   | close to or inside the disc | nested finer windows of the map around the camera | fixed window size, refilled in budgeted slices only when the camera moves |

   A finer window adds only the band its parent lacks and averages down to its parent exactly, so levels blend
   without popping and mass is conserved. The same holds for the mean SQUARE of the column: across a pixel it is
   transmittance that averages, so exp(-mean) draws distant dust too dark. With mean m and variance v,
   T = (1 + v/m)^(-m^2/v). On six extracted maps (mean optical depth 1.5, 16-texel average, face-on, even light)
   this cut the error from 6-24% to 0.2-4.4%. The generator therefore needs a part that can be evaluated for any
   region at any resolution from the coarse map, the structure curves and the seed.

## Ground preparation

- `GalaxyDescription.arms` holds log-spiral records only; traced curves need a node form that
  `buildGalaxyIsmMapArmForcing` rasterises. Every other arm consumer keeps the record.
- The cartesian bake holds a ratio to an 8x8 box mean with pedestal 1.0, which is wrong for `gasFloor` 0.
  The map-read layer needs the column itself, with mips; the ratio dies with the splats that read it.
- PR #1250 rewrites the fluid's dispatch and stage runner. This work leaves those files alone and rebases on it.

## Acceptance

- Map-read layer with a substituted reference: correlation >= .9 for bands from 0.62% up, face-on.
- Frame time within 0.3 ms of today at each of the seven `galaxy-renderer:perf` poses.
- No stripes, popping or seams edge-on, inside the disc, or while orbiting.
- Zoom from 60 kpc to 50 pc along one path: per-band contrast stays continuous, no visible level switch, frame
  time within the budget above throughout, and no view where the dust turns to smooth blobs or repeats.
- Tracer: on synthetic galaxies with noise, inclination and broken arms, median crest error under 1.5% of
  the radius, recall and precision over 0.9; on pure noise, at most 0.2 arms per image.
- Generated maps: per-band contrast within 25% of the reference; held-out galaxies reported beside tuned ones.

## Out of scope

Pushing, merging and changing the app's default look: the owner's call after seeing the result.
