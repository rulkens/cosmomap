"""What the builders read: per-channel .npy levels, clipped and zeroed in linear units."""
from pathlib import Path

import numpy as np
import torch

from grid import block_mean

CHANNELS = ("r", "g", "b", "ext")
TOP_QUANTILE = 0.9999
LOWEST_CODE = 2  # on the cube-root curve; anything under it is written as 0


def zero_below(top: float) -> float:
    return top * (LOWEST_CODE / 255) ** 3


def emission_top(samples: np.ndarray) -> float:
    return float(np.float32(np.quantile(samples[samples > 0], TOP_QUANTILE)))


def coded(values: np.ndarray, top: float) -> np.ndarray:
    """Clip to `top` and zero what would code under `LOWEST_CODE`, in place."""
    np.minimum(values, top, out=values)
    values[values < zero_below(top)] = 0
    return values


def level_path(out: Path, channel: str, factor: int) -> Path:
    return out / f"{channel}_d{factor}.npy"


def save_level(out: Path, channel: str, factor: int, values: np.ndarray) -> None:
    part = out / f"{channel}_d{factor}.part.npy"
    np.save(part, np.ascontiguousarray(values, np.float32))
    part.replace(level_path(out, channel, factor))


def level_volume(out: Path, factor: int, device) -> torch.Tensor:
    levels = [np.load(level_path(out, c, factor)) for c in CHANNELS]
    return torch.tensor(np.stack(levels), device=device)


def write_coarse_levels(out: Path, box: np.ndarray) -> dict:
    """(channel, x, y, z) at d4 to d4 and d8 files; returns peaks and tops."""
    positive = box[:3].ravel()[::7]
    top = emission_top(positive)
    ext_top = float(box[3].max())
    peaks = []
    for c, name in enumerate(CHANNELS):
        values = coded(box[c], ext_top if name == "ext" else top)
        peaks.append(float(values.max()))
        save_level(out, name, 4, values)
        save_level(out, name, 8, block_mean(values, 2))
    return {"peaks": peaks, "top": top, "extTop": ext_top}
