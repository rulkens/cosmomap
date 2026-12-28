"""The fitted descriptions both assets are built from (CONTRACT.md)."""
import json, pathlib
import torch

SEED = pathlib.Path(__file__).resolve().parents[3] / 'data/seeds/galaxy_arm_fits.seed.json'
# The numbers an arm carries at every knot; the wander is drawn in this order.
PER_KNOT = ('ay', 'ao', 'ad', 'off', 'dw')
# Without ngc3351: the wander the library's arm widths were drawn with had seven galaxies.
LIBRARY_WANDER = ('m51', 'ngc0628', 'ngc4321', 'ngc4254', 'ngc4535', 'ngc5248', 'ngc1365')


def arm_fits():
    """-> {galaxy: fit}, the numbers as tensors."""
    fits = json.loads(SEED.read_text())
    for fit in fits.values():
        for key in ('py', 'po', 'pd', 'pc', 'kc', 'lop', 'end'):
            fit[key] = torch.tensor(fit[key], dtype=torch.float32)
        for arm in fit['arms']:
            for key in PER_KNOT:
                arm[key] = torch.tensor(arm[key], dtype=torch.float32)
    return fits


def wander(fits):
    """How per-knot values wander about their arm's mean on real arms: spread and knot-to-knot memory."""
    out = {}
    for key in PER_KNOT:
        dev = [a[key] - a[key].mean() for fit in fits for a in fit['arms'] if a['main']]
        lag = sum(float((v[1:] * v[:-1]).sum()) for v in dev) / sum(float((v[:-1] ** 2).sum()) for v in dev)
        out[key] = (float(torch.cat(dev).std()), max(0.0, min(0.95, lag)))
    return out
