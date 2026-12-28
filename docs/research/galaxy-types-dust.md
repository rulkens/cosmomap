# Dust in lenticular and irregular galaxies

For whoever models these types. Data: `data/seeds/galaxy_dust.seed.json`; maps and limits:
[galaxy-dust-extraction.md](galaxy-dust-extraction.md). `r25` is the radius of the 25 mag/arcsec2
isophote (the "disc"). Held-out galaxies (NGC 4459, NGC 4214) are in no number below.

## Measured by us

From the column maps. Emission maps are brightness, not mass. "Sky" rows are not deprojected, so
their radii are projected. R50/R90 hold 50%/90% of the map's dust inside radius 1.

| Galaxy | R50, R90 (r25) | R90 kpc | Shape (r25) | Centroid offset (r25) | Top 10% of area holds |
| --- | --- | --- | --- | --- | --- |
| NGC 4526, near side only | .06, .08 | 1.3 | disc peaking .07, half .08, tenth .09 | .04 (one side seen) | 29% |
| NGC 5866, sky, edge-on | .12, .35 | 4.9 | lane, half .09, tenth .19 | .00 | 62% |
| M104, sky, i 84 | .32, .61 | 7.2 | ring at about .6, inner part nearly empty | .00 | 68% |
| NGC 1316, sky | .08, .19 | 7.4 | centre plus loose filaments, half .06, tenth .14 | .01 | 40% |
| NGC 1291, sky | .23, .91 | 12.6 | central spiral inside .16 and ring .72 to .90 | .01 | 86% |
| LMC | .37, .62 | 2.9 | broad disc, half .42, tenth .75 | .16 | 44% |
| SMC, sky | .29, .60 | 1.7 | bar and wing, half .28, tenth .55 | .12 | 49% |
| NGC 4449 | .55, .90 | 2.6 | no ring, long faint tail, tenth .85 | .08 | 38% |
| IC 10 | .59, .94 | 0.6 | filled to the edge, half .53, tenth 1.0 | .08 | 46% |
| M82, sky, edge-on | .12, .34 | 2.0 | starburst core plus wind | .01 | 54% |
| Spirals: NGC 628, 2835, 4254, 4321, IC 5332 (JWST) | .21-.38, .35-.62 | 3-8 | disc with arms | .02-.06 | 35-55% |

"Shape": outer radius where the azimuthal mean falls to half or a tenth of its peak.
The spiral rows are cut where the JWST mosaic ends, so their R90 is a lower limit.

- **Edge sharpness:** NGC 4526's dust disc falls from half to a tenth of peak within 10% of its
  radius. NGC 1291's ring is narrow (width about a quarter of its radius). Irregulars have no edge:
  NGC 4449 and IC 10 fade over 1 to 2 times their half-peak radius.
- **Cavities** (enclosed regions under a quarter of the mean; median and largest diameter): LMC 110
  and 410 pc, SMC 100 and 140 pc, IC 10 30 and 120 pc, NGC 4449 (JWST) 54 and 140 pc; the five
  spirals 210-310 and 900-1700 pc. This depends on resolution and mask holes; the finder misses
  every open cavity, so LMC supershells are under-counted.
- **Thickness** (FWHM across the lane, 2" beam removed; upper limits, the lane also has radial
  width): M104 350 pc (.03 r25) at .14-.33 r25, 480 pc at .42; NGC 5866 600-1100 pc (.04-.08 r25),
  2 kpc where the warp crosses; M82 420-620 pc near the core, 1 kpc at .3 r25.
- **Amount, 8 um less starlight, mean over the measured disc (MJy/sr):** NGC 1291 .014, NGC 5866
  .08, M104 .12, NGC 1316 .15, NGC 4449 .70, IC 10 1.2, M82 6.7. Different radii and projections:
  only the order of magnitude (lenticulars 5 to 100 times fainter than starburst irregulars) holds.
- **Clumpiness:** irregular dust is filaments and knots on a diffuse floor, and no more
  concentrated than spiral dust by the top-10% share. Lenticular rings and discs are smooth along
  azimuth with flocculent fine structure (NGC 4526, seen by eye, not measured).

Not measured: young stars (no H-alpha or UV here), absolute optical depth, the far side of any
absorption map. NGC 584 (early type) showed no dust above leftover starlight and noise.

## From papers

Amount

- Herschel Reference Survey ([Smith+2012](https://arxiv.org/abs/1112.1408)): dust detected in 62% of
  S0/S0a and 24% of ellipticals. log(Md/M*) = -4.3 for detected early types, -5.1 with
  non-detections, -2.59 for spirals. So an S0 with dust holds about 1/50 of a spiral's dust per
  stellar mass. Mean log Md of detected S0/S0a: 6.3 (solar masses).
- LMC dust mass 7.3e5, SMC 8.3e4 solar masses ([Gordon+2014](https://arxiv.org/abs/1406.6066)).
- Bright Virgo early types with any dust feature: 42% (11 of 26; [Ferrarese+2006](https://repository.rit.edu/cgi/viewcontent.cgi?article=2184&context=article), ApJS 164, 334).

Where it sits

- Molecular gas in early types reaches a mean radius of 1.1 kpc, against 2.1 kpc in spirals; about
  the same once scaled by the stellar scale length ([Davis+2013](https://arxiv.org/abs/1211.1011)).
- NGC 4526: CO disc radius 14" = 1.1 kpc ([Young+2008](https://arxiv.org/abs/0712.4189)).

Cavities and thickness

- LMC HI shells: 40 pc to 1.2 kpc; gas scale height about 180 pc
  ([Kim+1999](https://iopscience.iop.org/article/10.1086/301116)). Shells above about 360 pc
  diameter have broken out of the gas layer.
- Faint dwarf irregulars: HI discs have intrinsic axial ratio about 0.6
  ([Roychowdhury+2010](https://arxiv.org/abs/1002.4474)), stars about 0.5
  ([Roychowdhury+2013](https://arxiv.org/abs/1308.6200)). They are thick, so deprojecting one as a
  thin disc is wrong.

Young stars

- Early types: 8 of 48 SAURON galaxies show strong ongoing star formation, in fast rotators
  ([Shapiro+2010](https://academic.oup.com/mnras/article/402/4/2140/986444)). In NGC 4526, 82% of
  the 24 um flux is put down to young stars in the disc ([Young+2009](https://arxiv.org/abs/0811.1381)).
- Irregulars: no number taken. That their bright dust knots are the rims of star-forming regions is
  our belief from the images, not checked against H-alpha.

## What a generator should differ in (our reading, not measured)

- Lenticular: one compact disc or ring with a sharp edge, centred, thin, smooth; or nothing. A
  merger remnant (NGC 1316) is loose filaments with no disc.
- Irregular: no centre of symmetry (offset .1 r25), no arms, filaments and small cavities, thick,
  brightest knots off-centre.
