# Learned dust refinement: a bounded experiment (2026-12-22)

**Verdict: do not adopt the model now.** By eye it beats the baselines, but by the dust score its margin
over an untrained exemplar method and over the hand-written refiner is within the noise.

## Task

Given a column map pooled 4x or 8x, produce the finer map. Every method but the hand-written one averages
back to its input exactly (2x2 softmax head, after Harder et al.).

## Tried

- **CNN** (`cnn2`): six 3x3 layers at coarse resolution, 4 children per pixel; inputs log contrast,
  orientation, parsec scale, 4 noise channels. 40,484 weights. Loss: patch-adversarial + sliced
  Wasserstein + per-octave amplitude. A first 23k-weight version under-shot fine contrast.
- **Neural cellular automaton**: 5,200 weights, 16 steps at fine resolution.
- **Exemplar**: nearest-neighbour child ratios from 120k training contexts (1.56M numbers).
- **Linear-Gaussian**: regression plus oriented, fitted-marginal noise (1,228 numbers).
- **Hand-written**: the refinement shader of branch `worktree-agent-aeedd3bb767340667` at `c49c19024`.

## Held-out scores

Official score (`dustScore`, after `ea7c3f8a3`), character mode, lower is better, mean of NGC 628, 1300,
4254 and 5068. Halves of each galaxy against each other: 7.8, far above the score's usual 1–3.3, so
differences of about 1 mean little here.

| method | from 4x | from 8x |
| --- | --- | --- |
| CNN | 1.5 | 2.7 |
| exemplar | 1.6 | 3.4 |
| linear | 2.2 | 4.7 |
| automaton | 2.8 | 7.1 |
| hand-written, re-averaged to the input / as is | 3.3 / 3.6 | 3.1 / 5.1 |
| phase-randomised detail (control) | 4.4 | 6.4 |
| no detail | 9.0 | 19.7 |

The control keeps the coarse map, which is why it is not far worse. On the four owner images (8x):
automaton 4.9, CNN 5.1, hand-written 7.7, linear 8.1, control 11.5.

Held-out tiles, two octaves: a fresh classifier tells real from CNN 88% of the time, automaton 96%, exemplar and
linear 100%. CNN detail contrast is within 2% of real. Nearest-training-patch correlation is 0.752 for
CNN output and 0.761 for real tiles, so no sign of memorising. Tiled and whole-window generation agree
to 1e-5.

## By eye

The CNN keeps filaments and cavities through five 2x zooms; exemplar and linear turn to grain. It also
has faults: bright speckle near NGC 628's nucleus, pitted dark patches in NGC 5068, and soft cloud with
no fine filaments past the data's resolution. Nobody would mistake it for the real map.

## Caveats

- **Training included NGC 1566, 1433 and 4303**, which the dust database (`f2e77eeba`) holds out. The
  four scored galaxies were never trained on. Not retrained, given the verdict.
- The database was not used; data came straight from PHANGS-JWST.
- `cnn2` was designed after seeing the first CNN's scores on these test galaxies.
- The hand-written refiner ran on a coarser parent grid than it was built for, through a polar resample,
  with no winding shear. Octave size and amplitude were tuned on the score on two training galaxies; its
  hatched look here may come from that. Compare it again in its own setting.
- Galaxies were not deprojected.

## Cost

CNN: 2.65 GMAC per 512x512 fill, an estimated 1–3 ms on an M1 Max in WGSL (not measured). Automaton:
23.6 GMAC. The hand-written shader is reported at 0.14–0.4 ms per 128x128 tile and ships no weights.

## Recommendation

Keep the hand-written refiner. A network is worth a second round only if the renderer shows that its
remaining lack is filament shape. That round needs: the database's split, more than the 28 minutes of
training used here, a fix for the speckle, data below 5 pc, and a measured WGSL port.

## Data and sources

Training: PHANGS-JWST v1.1 MIRI F770W (CC BY 4.0, [MAST](https://archive.stsci.edu/hlsp/phangs/phangs-jwst)),
15 galaxies; Edenhofer et al. 2024 face-on columns (CC BY 4.0), one quadrant held out. 7.7 um emission is
a proxy for column: star-forming regions read too bright. Owner images: test only.

Methods: [NCA textures](https://arxiv.org/abs/2105.07299),
[hard-constrained downscaling](https://arxiv.org/abs/2208.05424),
[sliced Wasserstein textures](https://arxiv.org/abs/2006.07229),
[SinGAN](https://arxiv.org/abs/1905.01164), [classifier two-sample test](https://arxiv.org/abs/1610.06545),
[example-based super-resolution](https://doi.org/10.1109/38.988747),
[Portilla and Simoncelli](https://doi.org/10.1023/A:1026553619983). Not tried:
[scattering spectra](https://arxiv.org/abs/2306.17210).

Code, weights, float32 outputs (`out/s/`, `out/float/`) and images are in the session scratchpad under
`scripts/learned/`; the scratchpad does not survive cleanup.
