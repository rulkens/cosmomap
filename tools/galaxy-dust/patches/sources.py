"""The library's source galaxies on their 100 pc cells: the dust pattern from the JWST column
(`<galaxy-dust>/<id>/training/`, less its star-formation-heated share), and where their fitted arms
run, painted one way for all (`geometry`)."""
import json, pathlib, sys
import numpy as np
import torch
from scipy import ndimage
import geometry
import light

HERE = pathlib.Path(__file__).resolve()
sys.path += [str(HERE.parents[1]), str(HERE.parents[1] / 'netpaint')]
import extractGalaxyDust as dust
import heating
from arm_fits import LIBRARY_WANDER, arm_fits, wander

CELL_PC = 100
SAMPLES = 4
MARGIN = 24          # cells kept round the footprint
FLOOR_WINDOW = 13    # 1.3 kpc: wider than an arm's lane bundle
AROUND = 8           # sigma in cells of "the lanes' strength round here"
# An arm's painted FWHM in kpc, at 0 and per kpc of radius: the drawn and traced medians, 0.6..0.9 kpc.
WIDTH_KPC, WIDTH_GROWTH = 0.45, 0.07
# Whose arms lend their mean widths to the sources' arms.
LENDER = 'ngc0628'
SEED = HERE.parents[3] / 'data/seeds/galaxy_dust.seed.json'


def lanes(value, share):
    """The target from a column on the cells; `share` is how much of each cell was measured."""
    labels, _ = ndimage.label(ndimage.binary_fill_holes(share > 0.99))
    whole = labels == np.bincount(labels.ravel())[1:].argmax() + 1   # detached strips are artefacts
    footprint = ndimage.binary_erosion(whole, iterations=3)
    # fill outwards from the footprint, so no filter sees its edge as a dark step
    near = ndimage.distance_transform_edt(~footprint, return_distances=False, return_indices=True)
    value = value[tuple(near)]
    floor = ndimage.gaussian_filter(ndimage.percentile_filter(value, 20, FLOOR_WINDOW), FLOOR_WINDOW / 3)
    lane = np.maximum(value - floor, 0)
    around = ndimage.gaussian_filter(lane, AROUND)
    pattern = lane / (around + 0.15 * np.median(around[footprint]))
    pattern = np.minimum(pattern, np.quantile(pattern[footprint], 0.995))
    pattern /= pattern[footprint].mean()
    lane = (lane / lane[footprint].mean()).astype(np.float32) * footprint
    return dict(pattern=pattern.astype(np.float32) * footprint, lane=lane, footprint=footprint)


def unheated(folder, column):
    """The training column (face on, so sky x cos i) read as `dust.extract` now reads its image; its
    harvest predates that. Left as it is where the galaxy has no H-alpha map."""
    entry = next(e for e in json.loads(SEED.read_text()) if e['id'] == folder.name)
    half = column.shape[0] // 2
    axis = (np.arange(column.shape[0], dtype=np.float32) - half) / half
    found = heating.heated_light(entry, str(folder), *np.meshgrid(axis, axis))
    if found is None:
        print(folder.name, 'no H-alpha: its column keeps the heating')
        return column
    light, resolution_pc = found
    seen = np.isfinite(column)
    cos_i = np.cos(dust.map_inclination(entry))
    gas = heating.gas_share(np.where(seen, column, 0) / cos_i, seen, light, resolution_pc,
                            heating.disc_pc(entry) / half)
    return np.where(seen, gas * cos_i, np.nan)


def cells_of(folder):
    """-> the lanes of one galaxy, cut to the footprint, with the frame: side, box, kpc."""
    meta = json.loads((folder / 'training/meta.json').read_text())
    column = unheated(folder, np.load(folder / 'training/channels.npz')['dust'].astype(np.float64))
    kpc = meta['discRadiusPc'] / 1000
    side = int(round(2 * meta['discRadiusPc'] / CELL_PC / 8)) * 8
    # the column is 1024 px over -1..1 of the disc
    at = np.linspace(-1, 1, side * SAMPLES + 1)
    at = (at[:-1] + at[1:]) / 2 * 512 + 512
    py, px = np.meshgrid(at, at, indexing='ij')
    fine = ndimage.map_coordinates(column, [py, px], order=1, cval=np.nan)
    seen = np.isfinite(fine)
    cells = lambda a: a.reshape(side, SAMPLES, side, SAMPLES).mean((1, 3))
    share = cells(seen.astype(np.float64))
    value = (cells(np.where(seen, np.maximum(fine, 0), 0)) / np.maximum(share, 1e-6)).astype(np.float32)
    whole = lanes(value, share)
    rows, cols = np.nonzero(whole['footprint'])
    y0, y1 = max(rows.min() - MARGIN, 0), min(rows.max() + MARGIN + 1, side)
    x0, x1 = max(cols.min() - MARGIN, 0), min(cols.max() + MARGIN + 1, side)
    # sides of a multiple of 8 cells
    y0, x0 = max(min(y0, side - (y1 - y0 + 7) // 8 * 8), 0), max(min(x0, side - (x1 - x0 + 7) // 8 * 8), 0)
    y1, x1 = y0 + (y1 - y0 + 7) // 8 * 8, x0 + (x1 - x0 + 7) // 8 * 8
    return dict({k: v[y0:y1, x0:x1] for k, v in whole.items()}, side=side, box=(y0, y1, x0, x1),
                kpc=float(np.float32(kpc)))


def arms_of(name, fit, lender, spread, kpc):
    """The fit's curves in a frame of radius `kpc`, one width law, and on each arm the width of one of
    the lender's arms, wandering as real arms' do."""
    scale = fit['radiusKpc'] / kpc   # the fit's frame is wider; centre and orientation are the same
    width = lambda radius: (WIDTH_KPC + WIDTH_GROWTH * radius * kpc) / kpc
    arms = [geometry.knots(dict(kind=c['kind'], nodes=[dict(angle=a, radius=r * scale, width=width(r * scale))
                                                        for a, r in c['nodes']])) for c in fit['curves']]
    arms = [a for a in arms if a]
    mains = [a for a in lender['arms'] if a['main']]
    pick = torch.Generator().manual_seed(sum(map(ord, name)))
    lent = [mains[int(torch.randint(len(mains), (1,), generator=pick))] for _ in arms]
    noise = torch.Generator().manual_seed(7)
    for arm, other in zip(arms, lent):
        n = len(arm['a'])
        # five draws an arm, one per wandering value; only the width moves the geometry
        for key, (std, memory) in spread.items():
            e = torch.randn(n, generator=noise)
            if key == 'dw':
                v = e.clone()
                for i in range(1, n):
                    v[i] = memory * v[i - 1] + (1 - memory ** 2) ** 0.5 * e[i]
                arm[key] = torch.full((n,), float(other[key].mean())).mean() + std * v
    return arms


def source_galaxies(raw):
    """-> {id: footprint, pattern, lane, channels, side, box, kpc} of `light.SOURCES` under `raw`, the
    galaxy-dust folder."""
    torch.set_num_threads(3)   # the thread count moves the last bit of the sums
    fits = arm_fits()
    spread = wander([fits[name] for name in LIBRARY_WANDER])
    out = {}
    for name in light.SOURCES:
        galaxy = cells_of(pathlib.Path(raw) / name)
        arms = arms_of(name, fits[name], fits[LENDER], spread, galaxy['kpc'])
        galaxy['channels'] = geometry.channels(arms, galaxy['side'], galaxy['box'], galaxy['kpc']).float().numpy()
        out[name] = galaxy
    return out
