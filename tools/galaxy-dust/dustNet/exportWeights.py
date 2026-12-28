#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "torch"]
# ///
"""A PyTorch state dict (train.py's checkpoint.pt) to public/lut/dustNet.bin.

Usage: uv run --script tools/galaxy-dust/dustNet/exportWeights.py <checkpoint.pt>
"""
import os
import sys

import torch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from model import Refiner, export_weights  # noqa: E402

net = Refiner()
net.load_state_dict(torch.load(sys.argv[1], map_location="cpu"))
export_weights(net)
