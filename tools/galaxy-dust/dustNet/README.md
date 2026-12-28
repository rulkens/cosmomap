# The learned dust refiner

A small convolutional net (23,452 weights, 92 KB) that turns a 192 x 64 log-polar dust guide
into the 1536 x 512 dust column of the ISM map, in three x2 steps. Every 2 x 2 keeps its
parent's area-weighted mean, so a guide cell's mean survives, and a seed fixes the result.

| File                   | What                                                            |
| ---------------------- | --------------------------------------------------------------- |
| `model.py`             | features, layers, head, noise and the weights file layout       |
| `train.py`             | training on `trainingSet.json`; writes `public/lut/dustNet.bin` |
| `exportWeights.py`     | a PyTorch checkpoint to the weights file                        |
| `makeParityFixture.py` | `parity.json`: a guide and PyTorch's output at 2048 cells       |
| `../probeDustNet.ts`   | the engine against `parity.json`, headless                      |

The engine side is `src/layers/milkyWay/field/dustNet/` and
`src/services/gpu/shaders/milkyWay/dustNet/dustNet.wesl`, the hand-written twin of `model.py`.

## Retrain

1. Fetch and extract the maps of `trainingSet.json` into `data/raw/galaxy-dust/<id>/derived/`
   (`fetchGalaxyDust.ts`, `extractGalaxyDust.py`). The maps with a `public domain` licence also
   need a sky frame subtracted; their seed rows and extractor support come with the dust
   database, not with this folder.
2. `uv run --script tools/galaxy-dust/dustNet/train.py`
3. `uv run --script tools/galaxy-dust/dustNet/makeParityFixture.py`
4. `npx tsx tools/galaxy-dust/probeDustNet.ts`

A change to the layers also changes `DUST_NET_WEIGHT_COUNT`, `DUST_NET_LAYER_BASES` and the
shader's hand-unrolled group counts.

## Training data and licences

33 galaxies, listed with source URL, licence and credit in `trainingSet.json`:

- 13 JWST MIRI 7.7 um maps from PHANGS-JWST (MAST HLSP, doi:10.17909/ew88-jt15), CC BY 4.0.
- 18 JWST programme 3707 maps (PI Leroy) from MAST, public domain.
- 1 JWST programme 1783 map of M51 (FEAST, PI Adamo) from MAST, CC0.
- 1 optical attenuation map of M51 from Legacy Surveys DR9 imaging, CC BY 4.0 (not JWST).

Gaia DR3 positions (CC BY-NC 3.0 IGO) were used only to mask foreground stars in those maps.
No owner-supplied image (`owner-*` in the seed) was in the training set. Held out and never
trained or tuned on: ngc1566, ngc1433, ngc4303, ngc5068 and the seed's held-out rows.
