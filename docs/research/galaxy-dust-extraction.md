# Extracting a dust map from a galaxy image

For `tools/galaxy-dust/`: which data gives a dust map, how it is taken out, and how far to trust it.
"Checked" means the source text was read; "search only" means a search summary and nothing more.

## Sources of dust maps

| Data | What it traces | Resolution | Use here | Checked |
| --- | --- | --- | --- | --- |
| [PHANGS-JWST](https://archive.stsci.edu/hlsp/phangs/phangs-jwst) F770W ([Williams+ 2024](https://arxiv.org/abs/2401.15142)) | 7.7 um PAH and dust emission | 0.27" | first choice where covered; inner disc only | page and MAST listing: products, CC BY 4.0 |
| JWST archive mosaics (M51, programme 1783) | same | 0.27" | M51 | MAST listing |
| [Legacy Surveys](https://www.legacysurvey.org/acknowledgment/) g, r, z cutouts | starlight, dimmed by dust | about 1" | whole disc, outside PHANGS | terms page: CC BY 4.0 |
| [PHANGS-ALMA](https://arxiv.org/abs/2104.07739) CO(2-1) | molecular gas | about 1" | not used: under 400 px across a disc radius, molecules only | sample table only |
| HST B/V attenuation | starlight, dimmed by dust | 0.1" | not used: partial coverage, volume | search only |
| [SINGS](https://irsa.ipac.caltech.edu/data/SPITZER/SINGS/) and [Enhanced Imaging](https://irsa.ipac.caltech.edu/data/SPITZER/Enhanced/SEIP/) Spitzer 3.6 and 8 um | PAH | 2" | lenticulars and irregulars; too coarse for spirals | listings |
| [HERITAGE](https://irsa.ipac.caltech.edu/data/Herschel/HERITAGE/) Herschel 500 um | cold dust | 36" (9 pc at the LMC) | LMC, SMC | listing |
| [Hubble Legacy Archive](https://hla.stsci.edu/) WFPC2 F555W | starlight, dimmed by dust | 0.1" | inner dust discs of lenticulars | listing |

Geometry: PHANGS sample table ([Leroy+ 2021](https://arxiv.org/abs/2104.07739), VizieR J/ApJS/257/43);
THINGS table 1 (Walter+ 2008, VizieR J/AJ/136/2563); M51 from
[Colombo+ 2014](https://arxiv.org/abs/1401.3759) (PA 173, i 22; search only). Foreground stars:
Gaia DR3 through VizieR ([Gaia licence](https://www.cosmos.esa.int/web/gaia-users/license), CC BY-NC
3.0 IGO; the stars only shape masks). [MAST data use](https://archive.stsci.edu/publishing/data-use):
mission data are public domain, high-level products CC BY 4.0.

## The wider database (2026-12-22)

About 80 JWST F770W maps: the PHANGS-JWST high-level mosaics, plus calibrated level-3 mosaics of
other programmes, mostly 3707 (PHANGS cycle 2). A level-3 mosaic usually still holds the thermal and
zodiacal background (8.7 MJy/sr on NGC 2903), so its seed row carries the visit's off-galaxy field as
a `sky` file, whose median the extractor subtracts. Mosaics with `S_BKDSUB = COMPLETE` in the header
(programmes 1783, 3429, 10046) are already subtracted and have none. Where the off field itself holds
galaxy or a different level (M33), `skyPercentile` takes the mosaic's own 1st percentile. Where the
background steps between a mosaic's tiles (NGC 3344, NGC 3368), `skyFloor` subtracts a surface fitted
to the 3rd percentile of 8 x 8 blocks, which also removes the disc's diffuse floor. The off field must be the same visit's: another visit's gave an empty map. Only the SCI extension is downloaded.

Each map is also written as square pixels before the log-polar step (`square.f32`, parsec per pixel in
`square.json`). `patch` rows are single fields off the galaxy's centre (M33, M101, M81, M94,
NGC 4395): texture data with no disc map. Held out: the first 32 bits of SHA-256 of the galaxy id
below 0.2 (patches go with their galaxy), plus the four chosen earlier. Rows that existed before the rule stay
as they were.

## Methods in the literature

- **Optical depth** ([Faustino Vieira+ 2023](https://arxiv.org/abs/2306.11508), M51, HST V; checked
  by the coordinating session): fill point sources; I0 = median filter of about 600 pc;
  tau = -ln((I - f I0) / (b I0)), b = 0.53, f = 0.47 calibrated against Herschel. Negative tau is 0,
  pixels at or below f I0 are saturated. A foreground screen (f = 0) is the wrong geometry.
- **Filaments** ([Thilker+ 2023](https://arxiv.org/abs/2301.00881), NGC 628): a minimum over circular
  median filters up to 32 pc removes stars and keeps small lanes; it biases brightness low, so it is
  not fed to the tau formula. Optical and mid-IR filaments overlap only about 40% at 25 pc (about 55%
  cumulative to 200 pc), partly because optical light does not show far-side dust.
- **Model subtraction and unsharp masking** ([Abramson+ 2016](https://arxiv.org/abs/1401.0023),
  search only) gave similar results on two Virgo spirals.
- **Catalogued filaments**: no downloadable PHANGS-JWST filament catalogue was found (search only).
- **Colour photographs, illustrations**: nothing published applies.

## What the extractor does

All images are first deprojected onto the disc plane (1200 px per disc radius).

| `method` | Map | Quantity |
| --- | --- | --- |
| `jwst-pah` | surface brightness, stars and compact clusters filled, 3 sigma noise shrink | relative brightness |
| `optical-attenuation` | the tau formula on g, I0 a 300 pc median of the residual from the radial profile | optical depth, not recalibrated |
| `emission-luminance` | owner renders: brightness above sky | relative contrast |
| `optical-ellipse` | the tau formula, I0 the 75th percentile round each elliptical isophote; light axis ratio fitted | optical depth, near side mostly |
| `infrared-nonstellar` | 8 um less 0.232 x 3.6 um ([Helou+2004](https://arxiv.org/abs/astro-ph/0406168)), sky taken at 1.2 to 1.8 disc radii | relative brightness |
| `far-infrared` | 500 um less sky | relative brightness |
| `arms-only` | the Milky Way illustration: starlight excess of the arms, written as `arms.f32` | not dust |

- Stars: Gaia sources with parallax or proper motion over 5 sigma, plus small round peaks. Masked
  before the median is taken, so no ring is left around them.
- Noise: estimated from the outer disc; what noise alone would produce is taken out, and the map fades
  where the starlight model is itself near the noise.
- `coverage.u8` is 1 where the cell is measured: inside the image and, for optical maps, not clipped to
  zero (negative or under the noise), so a score does not read a clipped cell as a gap. Mean 1 is taken
  over those cells. `flags.u8` bits: 1 negative (set to 0),
  2 saturated or clipped at the 99th percentile (lower limit), 4 star-filled. Scores should skip flagged cells.
- `column.json` records tracer, quantity, mean value before normalisation, kernel and its sensitivity.

## Lenticulars and irregulars

- **No disc to deproject** (`skyPlane`): edge-on galaxies, NGC 1316, NGC 1291, NGC 584, the SMC.
  Their maps are in the sky plane.
- **Irregulars** have no centre of symmetry. Centre, inclination and position angle are published
  values (seed `geometrySource`): LMC from van der Marel & Cioni 2001, IC 10 from LITTLE THINGS,
  NGC 4214 from THINGS; NGC 4449 takes i 48 from its optical axis ratio, since its HI disc is warped.
- **Radius** of map radius 1 was chosen by eye to hold the dust; `r25Arcsec` converts it.
- A published HLA position was 0.5 to 1.6" off, so NGC 4526 and 4459 carry the nucleus measured on
  the image.
- SINGS headers keep SIP terms that the mosaics no longer have; the extractor ignores SIP unless
  CTYPE says `-SIP`.
- Limits: the 0.232 factor leaves a round halo of starlight in bright early types; Spitzer nuclei
  can be saturated (filled); M82's centre is patched from short exposures.

## Why the median is 300 pc, not 600

Measured on NGC 628: the optical map against its own JWST F770W map over the JWST footprint,
correlation of band-passed maps (blur in work px; radius 1200 px = 4.9').

| Median diameter | blur 3 | blur 8 | blur 20 |
| --- | --- | --- | --- |
| 300 pc | .35 | .54 | .75 |
| 600 pc | .31 | .45 | .64 |
| 1200 pc | .24 | .29 | .28 |

300 pc agrees best of the three. It keeps less of each lane (going from 600 to 300 pc cut mean tau to
0.38), and smaller kernels were not tried. With a large kernel the gaps between arms read as dust. A
colour (g against r) gate changed the 600 pc scores by under 0.03 and was dropped. **What is lost:**
dust wider than about 200 pc, so optical maps carry no arm-scale column and their radial profile
should not be trusted.

## Known limits

- Optical maps: lanes and clouds only; absolute tau depends strongly on the kernel; far-side dust is
  invisible; NGC 628 agreement with JWST is moderate (above).
- JWST maps: PAH brightness also follows the radiation field, so HII regions and arm ridges read high;
  starlight at 7.7 um remains in bulges and bars; no continuum subtraction.
- The Milky Way illustration paints dust as broad soft bands and grain that no kernel separates from
  the arms, so it is an arms-only entry.
- Owner images have no recorded licence; they stay out of git.

## Check against the owner's M51 dust image

Polar maps of `m51-optical` and `owner-m51-dust` were cross-correlated over rotation, scale and
mirroring (disc radius 0.1 to 0.7, band-passed; blur in ring cells).

| Blur | Best r | Rotation | Mirrored | Noise of r over rotations |
| --- | --- | --- | --- | --- |
| 2 | .51 | 189 deg | no | .06 |
| 6 | .66 | 189 deg | no | .11 |
| 12 | .78 | 189 deg | no | .22 |

All three scales find the same rotation, close to the 180 degrees expected from how the two images are
oriented (the companion is north on the sky and right in the owner's image), and no mirroring. That
checks the deprojection's handedness as well as the lanes.

## Tried and dropped

- `ngc0628-optical`: only 11% of the disc was measured (the rest under the noise); it was used for the
  kernel table above and then removed.
- Optical maps of M101, NGC 5055, NGC 3184 and NGC 7793: grain and noise blobs, sky over-subtraction
  (M101), a saturated star's bleed (NGC 5055), a missing strip of the mosaic (NGC 7793).
- NGC 6946: no Legacy Surveys coverage.
- A dust map from the Milky Way illustration (see above).
- NGC 404 (nucleus saturated, the faint spiral dust not visible), Holmberg II and NGC 6822 (stars
  and noise swamp the dust), NGC 584 (no dust: the map is leftover starlight).
