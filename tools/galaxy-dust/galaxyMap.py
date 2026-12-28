"""
galaxyMap.py: a map as a measurement file holds it (`utils/storeGalaxyMaps.ts`): base64 of codes
0..255, one byte a cell, or two (low first, over 257) under `bits` 16 where a code has a fraction.
"""

import base64

import numpy as np


def codes(record):
    """A `{grid, bytes, bits?}` map's cells, flat."""
    raw = base64.b64decode(record["bytes"])
    if record.get("bits") == 16:
        return np.frombuffer(raw, "<u2").astype(np.float32) / 257
    return np.frombuffer(raw, np.uint8).astype(np.float32)


def stored(cells, grid):
    """Cells of codes as a map, kept as they are."""
    flat = np.asarray(cells, np.float64).ravel()
    wide = not (flat == np.round(flat)).all()
    raw = np.round(flat * 257).astype("<u2") if wide else flat.astype(np.uint8)
    out = {"grid": grid, "bytes": base64.b64encode(raw.tobytes()).decode()}
    return {**out, "bits": 16} if wide else out


def light_codes(unit):
    """A picture's light over its brightest (0..1) as 16-bit codes of its square root: in 8 a
    bright nucleus leaves the disc steps that draw as rings."""
    return np.round(65535 * np.sqrt(np.clip(unit, 0, 1))) / 257
