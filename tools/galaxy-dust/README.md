# Galaxy dust tools

## Lane targets (`laneTargets/`)

The dust target for training a network that paints dust from arm curves: where a galaxy's photo is
dark and reddened, with the JWST 7.7 um column's fine structure where it exists. No arm curve is an
input.

```bash
uv run --script tools/galaxy-dust/laneTargets/laneTargets.py <wideSeed.json> <derivedDir> <outDir> [--guide <preset.json> <scale>]
uv run --script tools/galaxy-dust/laneTargets/laneControl.py <wideSeed.json> <derivedDir> <randomSeed>...
```

Inputs are what `fullExtent/buildFullExtentMaps.py` leaves: `derivedDir` holds `starless.fits`,
`column.f32` and `source.u8`, with `light.fits` in its parent. `--guide` only adds today's preset
guide to the sheet; `scale` is the guide's radius 1 in full-disc radii.

Outputs, all polar 512 rings x 1536 azimuths, log radius from .02 to 1:

| file                   | holds                                                 |
| ---------------------- | ----------------------------------------------------- |
| `target.f32`           | dust dimming, ln units of the mean of g and r, 0 to 3 |
| `target_source.u8`     | 0 no data, 1 optical, 2 JWST only, 3 both             |
| `target_confidence.u8` | 0 to 255; weight a training loss by it                |
| `target.json`          | scale factor, lane depths, source shares              |
| `<id>-lanes.jpg`       | photo, JWST, guide, target, smooth light x target     |

A lane is a dip that stands over the galaxy's own scatter in lane-free cells, at one false-alarm
rate for all. Inside the JWST footprint the column keeps its texture, its strongest lanes matched to
the optical's, and both fade out over the footprint's last twentieth so no outline is left. One factor
per galaxy then matches the lit smooth light's lane depth to the photo's (young clumps filled in, so
the gaps between them do not count).

Limits, from the control and seven galaxies:

- On synthetic galaxies the measure's correlation with the true lanes is about 0.35 to 0.6, and it
  finds about half of the true lane cells.
- M51, NGC 4254, 4321 and 1300 give usable targets. NGC 628, 1365 and 4535 do not: the optical finds
  almost nothing outside their JWST footprint. Leave them out of training.
- A factor of 12 means the search hit its limit and the photo's lane depth was not reached.

## Sharp dust maps (`fullExtent/buildSharpDust.py`, `writeSharpDustMaps.ts`)

A document's dust map at 1536 x 512, out to the full radius, with no edge where JWST stops.

```
uv run --script tools/galaxy-dust/fullExtent/buildSharpDust.py <extentDir> <galaxyDustDir> <id>...
npx tsx tools/galaxy-dust/writeSharpDustMaps.ts <galaxyDustDir> <id>...
```

`<extentDir>/<id>/` is what `buildFullExtentMaps.py` leaves: `seed.json`, `light.fits`,
`derived/{starless.fits,light.json}` and the wide mosaics. JWST is read from
`<galaxyDustDir>/<id>/f770w.fits`.

- **Size**: 1536 x 512, the ISM map's own, which the renderer takes past the dust net: no invented
  x2 step. `measured/mapLook.json` `dustDetail` 0 lays the dust down the same smooth way in height:
  the thickness and lump noise read as a 100 pc mesh over the measured column.
- **Level** comes from the wide map alone, so nothing steps at the JWST outline.
- **Detail** (the ratio to its own blur) is JWST's inside the outline and the wide map's outside,
  brought to the same contrast, with the optical lanes added.
- **A galaxy whose wide map is a photo** is an estimate outside JWST: the footprint's ring level,
  faded from half the radius, shaped by the starlight's arms.
- **Amount**: `fitDustAmount.py <extentDir> <galaxyDustDir> <transmitDir> <id>` writes
  `derived/sharp.json`: the A_V at which the red light over the renderer's transmission stops
  correlating with the column, else the type's typical value.
- **Light**: `buildSharpLight.py` divides the photo by `<extentDir>/<id>/derived/transmission.f32`,
  the `bench transmit` result at the document's `dust.meanAv`. The Map model draws light as sharp as
  its dust, so the built document draws the photo back. `writePresetLight.py <galaxyDustDir> <lightDir> <id>...`
  then writes its guide as the measurement files the assembler reads.
- **Brightness**: the guide's `dimming` (light before dust over light seen, from the same
  transmission) is what `galaxy:assemble` scales the luminosity by; the rule by A_V stands only
  where none was measured.
- **Rings**: `<extentDir>/<id>/derived/radial.json` (`{radius, factor}`) multiplies the light ring
  by ring: photo over drawn, from a round trip of the built document.
- IC 5332's F770W is noise at its depth and is not used: the whole disc is that estimate.

## Photo rebuilds (`photoRebuild/`)

A galaxy's document again from a survey's g,r cutout. In order, over `routeGalaxyPhotos.ts`' job
list:

1. `chooseSource.py`: picks the survey by score (published g and g-r, sky, centre), which it writes
   to `measured/source.json` with each candidate's zero point.
2. A disc seen under about 65 degrees: `buildSurveyGalaxy.py`, `writeSurveyMeasurements.ts`,
   assemble, then bench `transmit` into `derived/transmission.f32` and `buildSharpLight` again.
3. A galaxy without a disc, or a steep one: `measureSpheroid.py`; for a steep disc with published
   numbers also `writeSteepDisc.ts`.

The cutout comes out of `fetchCutout.py` with its mosaic strips levelled (`levelSeams.py`: an edge
at any angle). Its dust is a smooth radial column plus only the lanes both darker and redder than
the photo's own grain, so that no dust the photo lacks is divided out of the light. The light maps
take 1536 x 768 where the seeing is finer than a cell, the dust column 768 x 256. Their look takes
`dustDetail` 0, which also lays the dust down smoothly in height: no cloudiness that the map does not
show.

A galaxy no optical survey shows whole (M31, M33) takes `buildInfraredGalaxy.py` instead, after
`fetchGalaxyDust.ts`, then `writeSurveyMeasurements.ts`, `writeSharpDustMaps.ts` and assemble. Dust
is WISE 12 um less the stars' share of 3.4 um, at a published mean A_V; the g,r is made from 3.4 um
and GALEX NUV at the seed's two colours.

The maps are a thin disc's, so in a galaxy inclined 65 degrees or more what is thick, or finer than
the beam, comes out drawn along the minor axis. `writeRingMaps.ts`, run after the maps are written,
cuts each map to its major-axis profile, one column wide. A seed's `armOldRatio` states how much brighter
an arm is than its surroundings in old light there. A published bar the
picture cannot give is a row of `data/seeds/galaxy_bars.seed.json`, put in at assembly. Such a document is painted from its curves
as an invented galaxy is, each ring keeping the measured amount. Rings or arms traced by hand go in
`data/seeds/galaxy_structures/full-<id>.json` (then `writeGalaxyStructures.ts`); without a trace the
arms are invented by type.
