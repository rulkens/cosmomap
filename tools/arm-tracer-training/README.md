# Arm tracer training

Trains the network behind `traceGalaxyStructure`
(`tools/galaxy-renderer/src/matcher/learnedTrace/`): 256,751 weights, a U-Net over a
384 x 192 log-polar grid. These files make the committed `armNet.f16.bin` (run tag `r3`).

## Data

| data               | from                                                            | used for                 |
| ------------------ | --------------------------------------------------------------- | ------------------------ |
| synthetic galaxies | `gen.py`                                                        | most of training         |
| dust column maps   | `tools/galaxy-dust` (`data/raw/galaxy-dust`)                    | texture bank (`bank.py`) |
| human arm curves   | `tools/galaxy-truth` (`data/raw/galaxy-truth/truth/arms/train`) | fine-tuning              |

Held out, never trained or tuned on: `ngc1566`, `ngc1433`, `ngc4303`, `ngc5068`, and
`truth/heldout/`. The bank also skips `owner-milky-way`. M83, M31 and the famous photos were
looked at, never trained on. `truth/arms/tune/` chose between designs.

Licences:

- Arms: Galaxy Zoo: 3D (Masters et al. 2021, SDSS DR17 VAC). SDSS data are public domain,
  images CC BY 4.0, credit Sloan Digital Sky Survey. Geometry: NSA via MaNGA drpall.
- Dust maps: sources and licences per entry in `data/seeds/galaxy_dust.seed.json`.
- EFIGI (the type set of `tools/galaxy-truth`) states no licence; this network does not use it.

## Commands

Python 3.12, torch 2.16, numpy 2.5, scipy 1.18, pillow 13. Training runs on an Apple GPU
(`mps`). Run from the repository root with `T=tools/arm-tracer-training`,
`W=data/raw/arm-tracer`:

```bash
mkdir -p $W && export OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python $T/bank.py data/raw/galaxy-dust $W/bank.npy
cd $W && P=../../../$T/train.py
python $P --bank bank.npy --minutes 6 --tag stage1
python $P --bank bank.npy --minutes 90 --resume stage1.pt --tag synth
python $P --bank bank.npy --minutes 16 --resume synth.pt --lr 7e-4 --real 3 \
  --truth ../galaxy-truth/truth --tag fine
python $P --bank bank.npy --minutes 42 --resume fine.raw.pt --lr 1.2e-3 --real 2 \
  --truth ../galaxy-truth/truth --tag r3
cd ../../.. && python $T/exportWeights.py $W/r3.pt
```

`exportWeights.py` also rewrites the parity fixture in `tests/fixtures/armNet/`.

## The node model

`traceGalaxyStructure` judges its proposed curves with a small model
(`matcher/structureTrace/judge/nodeModel.json`: one tanh layer of 24 over `nodeFeatures`).
Changing a feature, the network or the image sampling means refitting it, then scoring with
`tools/galaxy-dust/scoreGalaxyTraces.ts`:

```bash
python $T/nodeSynth.py $W/nodeSynth
npx tsx $T/dumpNodeFeatures.ts $W/nodes --synth $W/nodeSynth
python $T/fitNodeModel.py $W/nodes
```

The dump reads the hand-marked dust maps (`data/seeds/galaxy_structures/dust-*.json`) and
the `tune` split of `tools/galaxy-truth`; `nodeSynth.py` also needs scipy.

## What does not reproduce

- The committed `nodeModel.json` was fitted on the same kind of rows, taken by a prototype
  that sampled the network's input straight from each log-polar map, and also on 15
  face-on photos without arms. A refit with the scripts below gives a similar model, not
  this one.
- Runs are budgeted in minutes and the generator is seeded from the clock (augmentation and
  initial weights use fixed seeds 1 and 3), so a rerun gives a similar network, not this one.
- The committed `gen.py` is the one `r3` was trained with. The three earlier stages ran
  earlier revisions of it (stage1 drew spirals only). `r3` ran about 8,000 steps on a shared machine:
  stage1 about 3,000, `synth` 31,000, `fine` 2,700.
- Fine-tuning does not filter the truth index's `dropped` grade.
