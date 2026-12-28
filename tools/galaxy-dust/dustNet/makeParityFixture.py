#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "torch"]
# ///
"""Writes parity.json: one guide, and the PyTorch output of the committed weights at sampled cells.

Usage: uv run --script tools/galaxy-dust/dustNet/makeParityFixture.py [id]
The guide is 8 bit, as the renderer's guides are, binned from the map of `id` (default ngc0628).
"""
import base64
import json
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from model import HERE, RAW, SPAN, import_weights, refine_disc, training_set  # noqa: E402

AZ, RINGS, SEED, SAMPLES = 192, 64, 7, 2048


def guide_of(name):
    folder = os.path.join(RAW, name, "derived")
    a = np.fromfile(os.path.join(folder, "column.f32"), "<f4").reshape(512, 1536)
    cov = np.fromfile(os.path.join(folder, "coverage.u8"), np.uint8).reshape(512, 1536) > 0
    weight = np.exp(2 * SPAN * np.arange(512) / 512)[:, None] * np.ones((1, 1536))
    block = lambda v: v.reshape(RINGS, 8, AZ, 8).sum((1, 3))
    seen = block(weight * cov)
    col = np.where(seen > 0, block(weight * cov * a) / np.maximum(seen, 1e-30), 0)
    top = np.sort(col.ravel())[int(math.floor(0.995 * (col.size - 1)))]
    return np.round(255 * np.sqrt(np.minimum(col / top, 1))).astype(np.uint8)


def main():
    name = sys.argv[1] if len(sys.argv) > 1 else "ngc0628"
    row = next(r for r in training_set() if r["id"] == name)
    bytes_ = guide_of(name)
    guide = (bytes_.astype(np.float64) / 255) ** 2
    weight = np.exp(2 * SPAN * np.arange(RINGS) / RINGS)[:, None] * np.ones((1, AZ))
    guide = (guide / ((guide * weight).sum() / weight.sum())).astype(np.float32)
    out = refine_disc(import_weights(), guide, row["radiusKpc"], seed=SEED).ravel()
    cells = np.random.default_rng(0).choice(out.size, SAMPLES, replace=False)
    cells.sort()
    fixture = {
        "source": name,
        "radiusKpc": row["radiusKpc"],
        "seed": SEED,
        "guide": base64.b64encode(bytes_.tobytes()).decode(),
        "cells": cells.tolist(),
        "values": [float("%.7g" % v) for v in out[cells]],
    }
    with open(os.path.join(HERE, "parity.json"), "w") as handle:
        json.dump(fixture, handle, separators=(",", ":"))
        handle.write("\n")


if __name__ == "__main__":
    main()
