"""Light on the dust's picks: each source keeps only its light's detail (a ratio to its own blur), and
the painted picture keeps every amount at that width and wider. Sources are the measured maps, on
each dust target's 100 pc grid."""
import json, os, sys
import numpy as np
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import galaxyMap  # noqa: E402

SOURCES = ('m51', 'ngc0628', 'ngc3351', 'ngc4254', 'ngc4321', 'ngc4535', 'ngc5248')
DETAIL_SIGMA = 8.0       # cells: a source's detail is what is finer than this
# cells: the painted picture is blurred this much under the detail. Narrower than DETAIL_SIGMA, or the
# blur takes most of what the painted arm does along its length (measured arms vary at 1 kpc).
ENVELOPE_SIGMA = 4.0
MOST = 16.0              # no cluster is taken for more than this many times its surroundings
HELD = 0.3               # widths: the part of an arm whose mean light is held to the painted arm's
OLD_BETWEEN = 0.35       # share of the old light's copied contrast between the arms
# g-r about the galaxy's own light-weighted g-r by r / radius, on the arms and off them: SOURCES' means
COLOUR_RADII = (0.075, 0.225, 0.375, 0.525, 0.675, 0.825)
ARM_COLOUR = (0.104, -0.024, -0.06, -0.08, -0.076, -0.047)
BETWEEN_COLOUR = (0.121, 0.026, -0.014, -0.035, -0.037, -0.022)


def gauss(m, sigma):
    return ndimage.gaussian_filter(m, sigma, mode='nearest')


def polar(path, key):
    value = json.load(open(path))[key]['value']
    grid = value['grid']
    a = galaxyMap.codes(value)
    a = a.reshape(grid['rings'], grid['columns']).astype(np.float32) / 255
    return -0.2 + 1.6 * a if key == 'maps.colour' else a ** 2


def sample(m, x, z, r_min=0.02):
    """A polar map at disc coordinates, radius 1 at its rim."""
    rings, columns = m.shape
    column = np.mod(np.arctan2(z, x) / (2 * np.pi), 1) * columns - 0.5
    row = np.log(np.maximum(np.hypot(x, z), r_min) / r_min) / (-np.log(r_min) / rings) - 0.5
    return ndimage.map_coordinates(m, [np.clip(row, 0, rings - 1), column], order=1, mode='grid-wrap')


class Sources:
    def __init__(self, raw, galaxies):
        self.raw, self.galaxies = raw, galaxies

    def __call__(self, name, sigma=DETAIL_SIGMA):
        """-> old and young over their own blur, colour minus its blur."""
        t = self.galaxies[name]
        side, (y0, y1, x0, x1), kpc = t['side'], t['box'], t['kpc']
        folder = f'{self.raw}/{name}/measured'
        radius = json.load(open(f'{folder}/extent.json'))['radiusKpc']['value']
        yy, xx = np.mgrid[2 * y0:2 * y1, 2 * x0:2 * x1]
        x, z = (((m + 0.5) / side - 1) * kpc / radius for m in (xx, yy))
        maps = {}
        for key in ('old', 'young', 'colour'):
            a = sample(polar(f'{folder}/photoLight.json', f'maps.{key}'), x, z)
            maps[key] = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3))
        dusty = np.clip(np.sqrt(np.maximum(t['pattern'], 0)) - 0.8, 0, 1)
        out = {}
        for key in ('old', 'young'):
            smooth = gauss(maps[key], sigma)
            floor = 0.05 * smooth.mean()
            ratio = 1 + (maps[key] / np.maximum(smooth, 1e-6) - 1) * smooth / (smooth + floor)
            if key == 'young':
                # the young split loses light under a lane, which the lane's own dust then dims again
                ratio = np.maximum(ratio, 0.15 + 0.55 * dusty)
            else:
                # the lane's own dust dims these stars: a source's leftover lane would dim them twice
                ratio += dusty * np.maximum(1 - ratio, 0)
            out[key] = np.minimum(ratio, MOST)
        colour = maps['colour'] - gauss(maps['colour'], sigma)
        out['colour'] = np.where(colour > 0, colour * (1 - dusty), colour)  # likewise its reddening
        return out


def hold(light, painted, r, dist):
    """Scale `light` so that each ring's arm cells and other cells have the painted picture's means."""
    arm = np.exp(-(dist / HELD) ** 2)
    at = np.linspace(0.025, 0.975, 20)
    bins = np.clip((r * 20).astype(int), 0, 19)
    factors = []
    for weight in (arm, 1 - arm):
        got = np.bincount(bins[r < 1], (weight * light)[r < 1], 20)
        said = np.bincount(bins[r < 1], (weight * painted)[r < 1], 20)
        factors.append(np.interp(r, at, said / np.maximum(got, 1e-9)))
    return light * (arm * factors[0] + (1 - arm) * factors[1])


def hold_colour(colour, old, r, arm):
    """Shift `colour` (g-r) so that each ring's arm cells and other cells have the measured galaxies'
    colour about the galaxy's own, weighted by the old light."""
    bins = np.minimum((r / 0.15).astype(int), 5)
    use = r < 0.9
    for _ in range(3):  # arm and other cells overlap by their weights
        shifts = []
        for weight, target in ((arm, ARM_COLOUR), (1 - arm, BETWEEN_COLOUR)):
            light = np.bincount(bins[use], (weight * old)[use], 6)
            got = np.bincount(bins[use], (weight * old * colour)[use], 6)
            off = np.where(light > 0, np.array(target) - got / np.maximum(light, 1e-30), 0)
            shifts.append(np.interp(r, COLOUR_RADII, off))
        colour = colour + arm * shifts[0] + (1 - arm) * shifts[1]
    return colour


def compose(inputs, detail, radius_kpc, sigma=ENVELOPE_SIGMA):
    """inputs: the painted picture's (h, w, 8). -> old, young, colour."""
    side = inputs.shape[0]
    yy, xx = np.mgrid[0:side, 0:side]
    r = np.hypot((xx + 0.5) * 2 / side - 1, (yy + 0.5) * 2 / side - 1)
    inside = r < 0.995
    dist = np.where(inside, inputs[..., 7], 1)
    arm = np.exp(-(dist / HELD) ** 2)
    out = {}
    for key, channel in (('young', 1), ('old', 2)):
        painted = np.maximum(inputs[..., channel] ** 2 - 1e-4, 0) * inside
        envelope = gauss(painted, sigma)
        if key == 'young':
            # a little young light between the arms, so the sources' sparse clusters have where to sit
            bins = np.clip((r * 20).astype(int), 0, 19)
            ring = np.bincount(bins.ravel(), painted.ravel(), 20) / np.maximum(np.bincount(bins.ravel(), minlength=20), 1)
            envelope = np.maximum(envelope, 0.15 * np.interp(r, np.linspace(0.025, 0.975, 20), ring))
        # the share of the copied contrast that shows off the arms: old stars are smooth there
        share = 1 if key == 'young' else OLD_BETWEEN + (1 - OLD_BETWEEN) * arm
        light = envelope * (1 + share * (np.maximum(detail[key], 0) - 1)) * inside
        out[key] = hold(hold(light, painted, r, dist), painted, r, dist) * inside
    colour = np.where(inside, inputs[..., 3] / 1.5, 0)
    weight = gauss(inside.astype(np.float32), sigma)
    out['colour'] = hold_colour(gauss(colour, sigma) / np.maximum(weight, 1e-6) + detail['colour'], out['old'], r, arm)
    return out
