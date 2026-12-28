# Structure of interstellar dust: targets for the generator and the 3D layer

Measured 2026-12-22. Machine-readable numbers: [`galaxy-dust-structure.targets.json`](galaxy-dust-structure.targets.json).
**V** = verified (measured here), **L** = literature, **I** = inferred.

Sources: **E** = Edenhofer et al. 2024 (CC BY 4.0, A&A 685, A82), median cube, |z| < 400 pc,
100 < ρ < 1150 pc. **E2k** = its 2 kpc validation product. **Le** = Leike et al. 2020 (CC BY 4.0,
[Zenodo 3993082](https://zenodo.org/records/3993082)). **P** = Planck GNILC dust opacity R2.01
(ESA / Planck Collaboration, via IRSA), six nearby clouds (Taurus, Ophiuchus, Chamaeleon, Polaris,
Perseus, Orion A).

## What to build

- Store the 3D layer as a **fine column map × a coarse normalised 3D shape volume**, not column × profile (V).
- Tune the generator's contrast only at σ ≥ 16 pc against E; below 8 pc use P (V).
- Set no filament width: dust is scale-free (V).

## 1. Face-on column (E, V)

Band = difference of Gaussians, σ in pc; value = std of band / mean column. A disc radius R maps
`scripts/an.py`'s % bands to σ = % × R.

| σ pc | 4–8 | 8–16 | 16–32 | 32–64 | 64–128 | 128–256 | 256–512 (E2k) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| contrast | ≥ .12 | ≥ .18 | .22 | .23 | .24 | .21 | .17 |
| half-disc spread | | | ±.02 | ±.03 | ±.01 | ±.02 | one disc |

Values below 32 pc are from ρ < 600 pc, where the map is sharper.

- **Column PDF:** mean A_V 0.29 mag; σ(ln N) 1.09, skew −0.75, median/mean 0.75, p5 .07, p95 2.8,
  p99 4.2; 19% of area below a quarter of the mean.
- **2D power slope** (±0.3): 8–32 pc −4.3 (map smoothing, I), 32–128 −3.3, 128–512 −2.2.
  Le gives −3.5 at 4–32 pc and P −2.9 to −3.8 at 0.4–17 pc. Target **−3.2 up to 100 pc, −2.2 beyond** (I).
- **Filaments** (band σ to 8σ, top 15%, skeleton): width 28 pc at σ 4, 65 pc at σ 16; P gives 1.2 pc
  at σ 0.25, 4 pc at σ 1. Width is 4–7 σ at every scale. Herschel's 0.1 pc width is L
  (Arzoumanian et al. 2011), not tested here.
- At σ 16: segments median 76, p95 220 pc; connected pieces median 108, p95 680 pc; the largest holds
  10% of skeleton length; 3.5 junctions per kpc; the top 15% of area holds 38% of mass.
- **Cavities** (below half the mean): 35% of area; inscribed diameter median 65, p90 160, max 360 pc;
  N(>D) ∝ D^−1.6.

## Parsec scale and below (P, V)

Median of six clouds, contrast against each cloud field's own mean; beam 5′ (0.2–0.6 pc).

| σ pc | .25–.5 | .5–1 | 1–2 | 2–4 | 4–8 |
| --- | --- | --- | --- | --- | --- |
| Planck contrast | .14 | .20 | .22 | .24 | .17 |
| E / Planck contrast | .13 | .25 | .42 | .58 | .72 |
| E–Planck correlation | .31 | .53 | .80 | .90 | .95 |

Column σ(ln N) within a cloud is 0.5–0.9, skewed positive (slightly for Polaris).

## 2. Vertical structure (E, V)

- **Mean profile** (ρ < 800): exponential fits best, h = **104 pc** (rms 4% of peak; holds 95% of the
  column). sech² h = 114 (5%), Gaussian σ = 90 (6%). Peak offset +5 to +9 pc.
- **Per 128 pc tile:** 16–84% half-width 111 ± 55 pc; midplane offset std 85 pc, p5–p95 −126 to +146.
- Thicker where the column is low: corr(ln N, half-width) = −0.46; offset is uncorrelated (0.12).
- **Waviness:** offset autocorrelation falls to 1/e at 280–450 pc (64–128 pc smoothing) and to zero at
  740 pc (E) or 1060 pc (E2k). The Radcliffe Wave (2.7 kpc long, wavelength ~2 kpc, amplitude 160 pc,
  Alves et al. 2020) is L; these discs are too small to measure its period.
- Midplane voxels: 1.0 mag/kpc mean, σ(ln ρ) 1.9, a third of the volume below a tenth of the mean.

### Midplane offset of the dense gas (L, read in the source)

The offsets above are local: within 1.25 kpc of the Sun, the Radcliffe wave included. Over the inner
Galaxy the molecular layer keeps closer to the plane.

- **Malhotra 1994** (astro-ph/9404028), Table 1: CO centroid at 23 tangent points, R/R0 .30–.85,
  mean −9 pc, std **22 pc** (our arithmetic on the table).
- **Nakanishi & Sofue 2006** (PASJ 58, 847; astro-ph/0610769), Table 2: a sinusoid in azimuth per
  1 kpc ring; inside 9 kpc its amplitude is 10–40 pc (std of the fits with their means **20 pc**,
  our arithmetic), rising to 83 pc at 9–10 kpc.
- Thickness, not offset: M51's compact CO has a scale height of 20–40 pc inside a 190–250 pc diffuse
  layer (Pety et al. 2013, arXiv:1304.1396). Massive disks have narrow dust lanes (Dalcanton et al.
  2004, astro-ph/0402472). Neither gives an offset.

### Thickness: one layer or two (L, read in the sources)

- **Xilouris et al. 1999** (astro-ph/9901158), seven edge-on spirals: **one** exponential dust disc,
  half as thick as the stars (zs/zd = 1.8 ± 0.6).
- **De Geyter et al. 2014** (arXiv:1403.7527), twelve CALIFA edge-ons: one disc again, dust over
  stellar scale height 0.50 ± 0.22; they give X99's V-band height as 0.23 ± 0.08 kpc.
- **Pety et al. 2013** is the two-layer one, and it is CO in M51, its heights inferred from velocity
  dispersion: Gaussian σ 20–40 pc compact and 190–250 pc diffuse, about half the flux each.

The layer keeps one sech² profile per column, thinner where the column is high (the MW dust
measurement above). A trial bake of Pety's two halves (no march cost) left a column half-width near
32 pc against the MW maps' 111 ± 55, and changed little outside views from inside the disc.

The shape bake therefore uses **22 real pc** for the offset alone, the same in every galaxy. Before,
it used the recipe's 94, which gives 55 recipe pc on the noise slice it reads, scaled by H/125: 64 pc
in M51. No source was found for the diffuse dust's offset, or for how either varies with radius; the
warp stays a separate term.

## 3. Rebuilding 3D from 2D (E, V)

Correlation with the true integration, after subtracting a uniform slab from both, so only structure
scores. All at 4 pc. Columns are elevation above the plane, then the sky from the Sun.

| format | 90° | 60° | 20° | 10° | 5° | 0° | Sun |
| --- | --- | --- | --- | --- | --- | --- | --- |
| column × one profile | 1.0 | .78 | .57 | .45 | .34 | .30 | .57 |
| + offset, thickness maps (32 pc) | 1.0 | .92 | .81 | .78 | .73 | .71 | .81 |
| 8 z-slab column maps (4 pc) | 1.0 | .97 | .91 | .89 | .87 | .84 | .89 |
| two layers, 5 channels (4 pc) | 1.0 | .99 | .96 | .96 | .95 | .94 | .95 |
| column × shape 96×96×32 pc | 1.0 | .91 | .90 | .90 | .90 | .89 | .89 |
| **column × shape 64×64×32 pc, r8** | 1.0 | .94 | .93 | .93 | .92 | .91 | .91 |
| column × shape 32×32×16 pc | 1.0 | .98 | .97 | .97 | .97 | .96 | .96 |

Per band at 10° (σ 4–8, 8–16, 16–32, 32–64, 64–128, 128–256 pc):

| format | correlation | contrast ratio |
| --- | --- | --- |
| column × profile | .19 .24 .33 .48 .51 .53 | .16 .21 .28 .36 .50 .74 |
| 64×64×32 shape | .44 .70 .92 .99 1.0 1.0 | .29 .46 .69 .87 .95 .99 |
| 32×32×16 shape | .74 .92 .99 1.0 1.0 1.0 | .49 .70 .87 .96 .98 1.0 |

**Format:** `density = column(x,z) × S(x,y,z)`, `S` a unit-integral vertical shape, trilinear. It
conserves the face-on column exactly. Over a 15 kpc disc, |z| < 400 pc: 64×64×32 pc cells are
4.3 M texels (4.3 MB r8), 96×96×32 1.9 M, 32×32×16 35 M (I).

**What the score hides.** Anything finer than a cell is extruded vertically. Ratio of across to
vertical gradient in the Sun view (truth 0.81): column × profile 3.5 (visible stripes), 64 pc shape
1.16, 32 pc shape 0.83. So the spec's column × vertical-profile layer will fail its own "no stripes
edge-on or inside the disc" test (I). Beside a cloud, a nested 3D window or 3D detail is still needed.

A generated or image-matched galaxy has no measured `S`: see section 5.

## 4. The map's own limits

- **Resolution falls with distance** (V): density variance at 4 pc lag (relative) drops about 9× from 150
  to 1100 pc; contrast at σ 2–4 pc is .074 inside 600 pc and .035 outside. Radial shells are spaced
  0.6 pc at 100 pc, 4.5 at 800, 7 at 1240; angular resolution 14′ (L).
- **Radial streaks** are visible in the face-on map (V, by eye). A gradient test at 8 and 32 pc gives
  0.8–1.05, so it does not quantify them. Do not copy radial elongation into a generator (I).
- **Posterior smoothing** (V): std/mean is 0.45–0.55 per voxel; the median cube holds 92–88% of the
  mean-field mass, falling with distance.
- **Cross-check with Le** (within 370 pc, V): column correlation by σ: 2–4 pc .24, 4–8 .50, 8–16 .78,
  16–32 .92, 32–64 .97. Contrast agrees within 10% even where positions do not. Le's columns are
  2.4× E's (different extinction units and median versus mean; I).
- **Trust** (I): positions from σ 8 pc, contrast from σ 16 pc, for |ρ| up to ~1.1 kpc. All of it is one
  solar-neighbourhood disc: no arm crossing statistics, no inner galaxy.
- **Not obtained:** Herschel column maps and the Vergely/Lallement cubes (their archives did not
  answer on 2026-12-22).

## 5. Generating S without 3D data

True Edenhofer column at 4 pc × generated shape, compared with the true cube on statistics only
(positions cannot match). Numbers: V unless marked.

**Recipe** (`H` = dust sech² height, 125 pc for the MW; lengths below × `H/125`; `L` = ln(cell column /
~1 kpc mean column); `n` = quintic value noise, lattice of uniform(−1, 1), times **2.50** (unit std),
own salt per use; `p = (x, y, z)`):

```
S on 64×64×32 pc cells
  z0  = 94·(0.7·n(xy/500) + 0.3·n(xy/167))                  midplane offset (shader: section 2)
  h   = clamp(110·exp(−0.6·L + 1.2·n(xy/100)), 16, 300)     thickness
  q   = R·(p + 60·n3v(p/192))                               warp, then a fixed tilt
  raw = sech²((z − z0)/h) · exp(1.2·n(q / (128,128,96)))    tilted lumps
  S   = raw / Σ_z raw·Δz

Grain on 8 pc voxels
  w   = p + 70·n3v(p/160)
  r(o) = [(1−|v_a(R_o·w/l)|)·(1−|v_b(R_o·w/l)|)]³,  l = 96, 48;  o = 0, 1     v = raw value noise
  g   = standardised (r(0) + 0.6·r(1));   M = exp(1.0·g)

density = column(x,y) · S·M / ∫S·M dz
```

`n3v` = three independent `n`. `R`, `R_o` = fixed random rotations. The product of two ridges peaks
where two noise zero-surfaces cross, which is a curve: that is what reads as filaments.

| Sun view / edge-on | truth | value lumps, no grain | value grain | **recipe** |
| --- | --- | --- | --- | --- |
| line share within 30° of plane, 1° / 8 pc | .70 / .64 | .92 / .90 | .88 / .91 | .68 / .63 |
| structure-tensor coherence, same | .39 / .38 | .52 / .54 | .42 / .44 | .39 / .38 |
| extrusion, 8 / 16 pc lag | .86 / .57 | 1.06 / 1.16 | 1.01 / .94 | .91 / .69 |
| across/vertical gradient | .81 / .80 | .67 / .68 | .69 / .63 | .78 / .78 |

- Recipe contrast over truth: Sun .97 1.04 1.10 1.24 1.25 1.10 (σ 0.5–1° to 16–32°); edge-on 1.26
  1.29 1.25 1.24 1.03 .85 (σ 4–8 to 128–256 pc). Just outside the spec's 25% in places.
- Offsets 43 pc std (truth 44), 1/e length 371 (448); half-width 107 ± 55 pc (111 ± 55);
  corr(ln N, half-width) −.39 (−.45). Latitude brightness mostly within 25%, worst .60 (p10, |b| 30–45).
- At 4° / 32 pc scales lines still lie flatter than truth (.95 against .78).
- **Tilted lumps matter most**: flat value lumps make the horizontal slabs, whatever the grain.
- **Sheet grain** (one ridge per octave, 3 octaves from 128 pc, warp 80, p 4, σ 0.9) is calmer and one
  noise cheaper, scores slightly worse on orientation (.67 / .59). Filament grain looks a little
  hairy at high latitude.
- Offset maps alone leave thickness 25% low; two sublayers gain less than the seed scatter (4 seeds,
  earlier value-lump recipe). One seed in four shifts the mean midplane: a 2.4 kpc disc is a small sample.
- **Sideways warp of the column lookup: rejected** (25% face-on column error at 20 pc rms). The
  per-column division keeps the column exact (error 0).
- **By eye:** wisps and curls now, no stripes or slabs. Still softer than truth, with no long coherent
  filaments or shells.

**Price** (I, not timed):

- `S`: 4 3D lookups per cell (3 warp + 1 lumps) and 3 2D per column; 4.3 MB r8 for a 15 kpc disc.
- Grain: 7 3D lookups per voxel (3 warp, 4 ridge); the warp can come from a 32 pc texture.
- **Bake grain only in a camera window**: 1×1×0.8 kpc at 8 pc is 1.6 M voxels (1.6 MB r8), 2×2 kpc is
  6.6 MB, plus one divisor map `∫S·M dz` at window resolution. Outside it `M = 1`; the column is the
  same either way, so fading `σ` to 0 at the edge leaves no seam. Window, fade and 8 pc divisor are untested.
- Far away the grain is sub-pixel and should be off.

### Radius and other galaxies

- MW dust sech² height 125 (+17/−7) pc, **no significant flaring** at R 4–8.5 kpc (L, Marshall+06). The
  fit here (114 pc) agrees. Keep `H` constant with radius; flaring of young stars or HI is not dust.
- No source for how offset amplitude varies with R. Keep it constant; the warp stays a separate term.
- Other galaxies: `H` ≈ stellar scale height / 1.8 (±0.6; L, Xilouris+99). Scaling the horizontal
  lattices with `H` as well is I.

## Reproduce

Scripts live outside the repo (session scratchpad, `dust3d/scripts/dust3d/`): `prep`, `face`, `vert`,
`big2k`, `large`, `wide`, `recon`, `shader`, `show`, `leike`, `planck`, `limits`, `extra`, `targets`; for section 5 `genlib`, `gentry`, `opt`, `opt2`, `opt3`, `final`,
`warp2`, `showgen`, `wisp`, `wispstat`, `showwisp`.
