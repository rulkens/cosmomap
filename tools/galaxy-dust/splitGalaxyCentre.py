"""
splitGalaxyCentre.py: takes the bulge and the bar out of a galaxy's dust-free light, as the
Gaussian bodies the renderer draws in 3D. Lengths in disc radii, x along the major axis.
"""

import numpy as np

from fitSersic import fit_sersic_disc, sersic, sersic_gaussians

# A bar's Gaussians in units of its length: (offset, sigma along, pole / sigma across, weight).
# The pairs give a flat top with a quick end; the middle pair stands taller, the peanut edge-on.
BAR_SHAPE = ((0.0, 0.24, 0.5, 1.0), (0.34, 0.2, 1.3, 0.8), (0.66, 0.19, 0.55, 0.55))
# m = 2 over m = 0 that counts as a bar, and how far its phase may wander.
BAR_M2, BAR_TWIST = 0.22, np.radians(8)
# The widest bulge fitted: classical and pseudo bulges stay inside it.
RE_MAX_KPC = 2.5
# A body's light is that brighter than this share of its peak: four sigmas of a Gaussian.
BODY_EDGE = np.exp(-8)


def scale_under(light, good, *bodies):
    """The largest factor, at most 1, at which the bodies together are nowhere brighter than `light`."""
    together = sum(bodies)
    lit = good & np.logical_or.reduce([body > body.max() * BODY_EDGE for body in bodies])
    return float(min(1, (light[lit] / together[lit]).min())) if lit.any() else 1.0


def under_light(light, good, *bodies):
    """
    The bodies as bright as the light holds, so that the map beside them is the light less exactly
    what is drawn: never emptied to a floor, and its texture left where a body stands. Each is first
    held under the light alone, then all together by one factor.
    """
    held = [scale_under(light, good, body) * body for body in bodies]
    together = scale_under(light, good, *held)
    return [together * body for body in held]


def drawn_bulge(sky_radius, shells, fit):
    """The bulge as the renderer draws it, Gaussian shells, holding the fitted Sersic's light."""
    shape = sum(share * np.exp(-0.5 * (sky_radius / sigma) ** 2) / sigma**2 for sigma, share in shells)
    return shape * (fit["bulge"] * sersic(sky_radius, fit["re"], fit["n"])).sum() / shape.sum()


def bulge_shells(fit, psf):
    return [[max(sigma * fit["re"], psf), share] for sigma, share in sersic_gaussians(fit["n"])]


def bulge_of(x, y, light, good, inclination, psf, re_max):
    """The bulge from the major-axis sectors, where deprojection does not stretch a spheroid."""
    radius = np.hypot(x, y)
    edges = np.r_[0, np.geomspace(max(psf, 0.004), 0.8, 36)]
    at, value = [], []
    along = np.abs(x) > 0.82 * radius
    for low, high in zip(edges[:-1], edges[1:]):
        ring = good & (radius >= low) & (radius < high)
        pick = ring & along if (ring & along).sum() > 12 else ring
        if pick.sum() > 3:
            at.append(radius[pick].mean())
            value.append(np.median(light[pick]))
    # A clipped core is a flat top: the fit reads only what lies outside it.
    centre = good & (radius < 0.05)
    top = centre & (light > 0.999 * light[centre].max())
    clipped = float(radius[top].max()) if top.sum() > 6 else 0.0
    fit = fit_sersic_disc(np.array(at), np.array(value), psf, clipped, re_max)

    # Sky axis ratio of the bulge's isophotes, and the spheroid flattening that projects to it. The
    # aperture takes the shape it finds: a round one reads a flattened bulge as round.
    sky_y = y * np.cos(inclination)
    lit = good & (light > 0)
    sky_q, turn = 1.0, 0.0
    for _ in range(10):
        along = x * np.cos(turn) + sky_y * np.sin(turn)
        across = sky_y * np.cos(turn) - x * np.sin(turn)
        inner = lit & (np.hypot(along, across / sky_q) < max(fit["re"], 3 * psf))
        # An irregular can have no light there at all, and so no shape to take.
        if inner.sum() < 3:
            break
        values, axes = np.linalg.eigh(np.cov(np.vstack([x[inner], sky_y[inner]]), aweights=light[inner]))
        sky_q = float(np.clip(np.sqrt(max(values[0], 0) / values[1]), 0.2, 1))
        turn = float(np.arctan2(axes[1, 1], axes[0, 1]))
    s, c = np.sin(inclination), np.cos(inclination)
    flattening = 0.65
    if s > 0.6:
        flattening = float(np.clip(np.sqrt(max(sky_q**2 - c**2, 0)) / s, 0.45, 0.85))
    return fit, flattening, clipped


def bar_of(x, y, light, good):
    """Position angle and length of the bar in the disc plane, or None."""
    radius, angle = np.hypot(x, y), np.arctan2(y, x)
    edges = np.linspace(0.06, 0.7, 23)
    runs, run = [], []
    for low, high in zip(edges[:-1], edges[1:]):
        ring = good & (radius >= low) & (radius < high)
        wave = np.sum(light[ring] * np.exp(-2j * angle[ring])) / max(light[ring].sum(), 1e-12)
        phase = -np.angle(wave) / 2
        strong = 2 * np.abs(wave) > BAR_M2
        if strong and run and abs(np.angle(np.exp(2j * (phase - run[-1][1])))) / 2 < BAR_TWIST:
            run.append((high, phase))
        else:
            run = [(high, phase)] if strong else []
            runs.append(run)
    # A bar starts near the centre and keeps one direction; arms wind.
    runs = [one for one in runs if len(one) >= 4 and one[0][0] < 0.35]
    if not runs:
        return None
    best = max(runs, key=len)
    mean = np.angle(sum(np.exp(2j * phase) for _, phase in best)) / 2
    return float(mean), float(best[-1][0])


def bar_bodies(x, y, light, good, angle, length):
    """The bar's Gaussians scaled to the light it has over the disc around it."""
    u = x * np.cos(angle) + y * np.sin(angle)
    v = -x * np.sin(angle) + y * np.cos(angle)
    radius = np.hypot(x, y)
    background = np.zeros_like(light)
    edges = np.linspace(0, 1.2 * length, 25)
    for low, high in zip(edges[:-1], edges[1:]):
        ring = (radius >= low) & (radius < high)
        if (ring & good).any():
            background[ring] = np.percentile(light[ring & good], 25)
    excess = np.where(good, np.maximum(light - background, 0), 0)
    core = (np.abs(u) < 0.8 * length) & (np.abs(u) > 0.15 * length) & (np.abs(v) < 0.45 * length)
    across = float(np.sqrt(np.sum(excess[core] * v[core] ** 2) / max(excess[core].sum(), 1e-12)))
    across = float(np.clip(across, 0.08 * length, 0.22 * length))

    blobs = [
        (side * offset * length, along * length, across, pole * across, weight)
        for offset, along, pole, weight in BAR_SHAPE
        for side in ((1, -1) if offset else (1,))
    ]
    shape = sum(
        weight * np.exp(-0.5 * (((u - at) / su) ** 2 + (v / sv) ** 2)) / (2 * np.pi * su * sv)
        for at, su, sv, _, weight in blobs
    )
    fit = good & (np.abs(u) < length) & (np.abs(v) < 2 * across)
    flux = float(np.sum(excess[fit] * shape[fit]) / max(np.sum(shape[fit] ** 2), 1e-12))
    total = sum(blob[4] for blob in blobs)
    return flux * shape, [[*blob[:4], blob[4] / total] for blob in blobs]


def split_galaxy_centre(x, y, light, good, inclination, psf, disc_kpc):
    """
    `x, y` an even square grid over the disc, `light` its old stars' dust-free light on it (a
    nuclear star-forming ring is not the bulge's), `disc_kpc` the disc radius. Returns the bulge's and
    the bar's guide records (share = of all the disc's light) and their projected light.
    """
    cell = float(x[0, 1] - x[0, 0]) ** 2
    disc = np.hypot(x, y) < 1
    total = float(light[good & disc].sum()) * cell
    fit, flattening, clipped = bulge_of(
        x, y, light, good, inclination, psf, RE_MAX_KPC / disc_kpc
    )

    # A spheroid on the sky is an ellipse of axis ratio sky_q: sky_q / cos(i) in the disc frame.
    sky_q = np.hypot(np.cos(inclination), flattening * np.sin(inclination))
    sky_radius = np.hypot(x, y * np.cos(inclination) / sky_q)
    shells = bulge_shells(fit, psf)
    model = drawn_bulge(sky_radius, shells, fit)
    # A clipped core is flat in the picture only: there the bulge may stand above the light.
    seen = good & (np.hypot(x, y) > clipped)
    rest = np.maximum(light - np.where(good, under_light(light, seen, model)[0], 0), 0)

    shape = np.zeros_like(light)
    found = bar_of(x, y, rest, good)
    if found:
        angle, length = found
        shape, blobs = bar_bodies(x, y, rest, good, angle, length)
    model, shape = under_light(light, seen, model, shape)
    bar, share = None, float(shape[disc].sum()) * cell / total
    if share > 0.04:
        bar = {"share": share, "angle": angle, "length": length, "blobs": blobs}
    else:
        model, shape = under_light(light, seen, model)[0], 0
    bulge = {
        "share": float(model[disc].sum()) * cell / total,
        "flattening": flattening,
        "shells": shells,
        "sersic": [fit["re"], fit["n"]],
        **({"clipped": clipped} if clipped else {}),
    }
    taken = model + shape
    return bulge, bar, np.where(good, np.minimum(taken, light), taken)
