#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
measureSpheroid.py: the light of a galaxy a photo cannot lay flat, off the cutout `chooseSource.py` picked.
Without a disc: a Sersic profile and axis ratio (measured/spheroid.json). A steep disc: an inclined
exponential disc and a Sersic bulge fitted to the light in projection (measured/inclined.json).
Usage: uv run --script tools/galaxy-dust/photoRebuild/measureSpheroid.py <jobs.json> <work> <dustDir> [id…]
`jobs.json` is routeGalaxyPhotos' list; `<work>/<id>/measured/source.json` names the survey.
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from scipy import ndimage, optimize

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from fitSersic import sersic, sersic_gaussians  # noqa: E402
from photoRebuild.buildSurveyGalaxy import disc_end, take_sky  # noqa: E402
from photoRebuild.fetchCutout import SPAN, SURVEY_NAMES, calibrated_cutout  # noqa: E402

# The share of the light in the body and in the halo, as `typicalGalaxy` gives an elliptical.
BODY = 0.98


def write_extent(job, work, measured):
    """The radius as the full disc on the cutout, as a survey rebuild states it (`discExtent.ts`)."""
    _, r, scale, survey = cutout(job, work)
    at = (np.arange(r.shape[0]) - (r.shape[0] - 1) / 2) * scale
    x, y = np.meshgrid(at, at)
    r = take_sky(r, x, y, job["radiusArcsec"])
    tilt = np.arccos(min(job["axisRatio"], 1.0))
    full = round(disc_end(job, r, scale, tilt, np.radians(job["paDeg"] or 0)), 1)
    with open(os.path.join(measured, "magnitude.json")) as handle:
        mpc = float(json.load(handle)["luminosity"]["source"]["from"].split(" at ")[1].split(" Mpc")[0])
    source = {"kind": "measured", "from": f"{full} arcsec of its {survey} cutout at {mpc} Mpc"}
    kpc = float(f"{np.radians(full / 3600) * mpc * 1000:.4g}")
    with open(os.path.join(measured, "extent.json"), "w") as handle:
        json.dump({"radiusKpc": {"value": kpc, "unit": "kpc", "source": source}}, handle)


def outline(light, scale, reach):
    """(axis ratio, position angle in radians from the image's +y) of the light inside `reach`."""
    size = light.shape[0]
    y, x = (np.mgrid[:size, :size] - (size - 1) / 2) * scale
    radius = np.hypot(x, y)
    # An isophote's own moments: clipped, so that stars and companions weigh no more than it does.
    level = np.median(light[(radius > 0.45 * reach) & (radius < 0.55 * reach)])
    inside = (radius < reach) & (light > level)
    weight = np.minimum(light, 3 * level)[inside]
    x, y = x[inside], y[inside]
    xx, yy, xy = (float((weight * a * b).sum() / weight.sum()) for a, b in ((x, x), (y, y), (x, y)))
    spread = np.hypot(xx - yy, 2 * xy)
    ratio = float(np.sqrt((xx + yy - spread) / (xx + yy + spread)))
    return ratio, float(0.5 * np.arctan2(2 * xy, yy - xx))


def profile(light, scale, reach, ratio, angle):
    """Median light in elliptical rings out to `reach`, as (radius, light)."""
    size = light.shape[0]
    y, x = (np.mgrid[:size, :size] - (size - 1) / 2) * scale
    major = x * np.sin(angle) + y * np.cos(angle)
    minor = x * np.cos(angle) - y * np.sin(angle)
    radius = np.hypot(major, minor / ratio)
    edges = np.geomspace(2 * scale, reach, 40)
    at = np.sqrt(edges[:-1] * edges[1:])
    rings = [light[(radius >= a) & (radius < b)] for a, b in zip(edges[:-1], edges[1:])]
    return at, np.array([np.median(ring) if ring.size else np.nan for ring in rings])


def total_gr(green, light, scale, ratio, angle, within):
    """g-r of all the light inside `within`, weighted by it, as published colours are taken."""
    radius, red = profile(light, scale, within, ratio, angle)
    blue = profile(green, scale, within, ratio, angle)[1]
    # Ring medians drop stars; a log-spaced ring's area goes as its radius squared.
    use = np.isfinite(red) & np.isfinite(blue)
    weight = radius[use] ** 2
    return float(-2.5 * np.log10((weight * blue[use]).sum() / (weight * red[use]).sum()))


def fit_sersic(radius, light):
    """(effective radius, index) of one Sersic body."""
    use = light > 0

    def miss(p):
        level, re, n = p
        return level + np.log(sersic(radius[use], np.exp(re), n)) - np.log(light[use])

    start = [np.log(np.median(light[use])), np.log(radius[-1] / 5), 3.0]
    bounds = ([-np.inf, np.log(radius[0]), 0.7], [np.inf, np.log(radius[-1]), 6.0])
    found = optimize.least_squares(miss, start, bounds=bounds, loss="soft_l1", f_scale=0.2)
    return float(np.exp(found.x[1])), float(found.x[2])


def radius_arcsec(measured):
    """The document's disc radius on the sky: `bulge.radius` is a share of it, not of R25."""
    values = {}
    for name in ("shape", "extent", "magnitude"):
        path = os.path.join(measured, name + ".json")
        if os.path.exists(path):
            with open(path) as handle:
                values.update(json.load(handle))
    mpc = float(values["luminosity"]["source"]["from"].split(" at ")[1].split(" Mpc")[0])
    return values["radiusKpc"]["value"] / (mpc * 1000) * 206265


def cutout(job, work):
    """(g, r, arcsec a pixel, survey name) of the galaxy's chosen cutout."""
    cube, _, survey = calibrated_cutout(job, work, os.path.join(work, job["id"]))
    return cube[0], cube[1], SPAN * job["radiusArcsec"] / cube.shape[2], SURVEY_NAMES[survey]


def measure(job, work, full):
    g, r, scale, survey = cutout(job, work)
    reach = job["radiusArcsec"]
    size = r.shape[0]
    y, x = (np.mgrid[:size, :size] - (size - 1) / 2) * scale
    outer = np.hypot(x, y) > 1.6 * reach
    g, r = g - np.median(g[outer]), r - np.median(r[outer])
    ratio, angle = outline(r, scale, reach)
    radius, light = profile(r, scale, reach, ratio, angle)
    re, n = fit_sersic(radius, light)
    gr = round(total_gr(g, r, scale, ratio, angle, re), 3)
    source = {"kind": "measured", "from": f"{survey} g,r profile: Sersic n {n:.1f}, Re {re:.0f} arcsec"}
    value = lambda v, unit=None: {"value": v, "source": source, **({"unit": unit} if unit else {})}
    shells = [{"sigma": s, "share": f, "gr": gr} for s, f in sersic_gaussians(n)]
    return {
        "bulge.light": value(BODY, "share"),
        "bulge.radius": value(round(re / full, 4)),
        # The sky's axis ratio: one picture cannot tell the true flattening, which is no rounder.
        "bulge.flattening": value(round(ratio, 3)),
        "bulge.gr": value(gr),
        "bulge.shells": value(shells),
        "disc.light": value(0),
        "disc.youngShare": value(0),
        "disc.lineShare": value(0),
        "disc.gr": value(gr),
        "bar.light": value(0),
        "dust.meanAv": value(0),
    }


# The dust lane of a steep disc hides the light within this share of the radius of its major axis.
LANE = 0.05
# Cells a side of the fitted image.
FIT_SIDE = 280


def young_share_of(gr):
    """The young share a disc of this colour has, through the typical values of Sa, Sc and Irr."""
    return float(np.interp(gr, [0.35, 0.54, 0.66], [0.25, 0.09, 0.04]))


def decompose(job, work, full):
    *bands, scale, survey = cutout(job, work)
    reach = job["radiusArcsec"]
    step = max(bands[1].shape[0] // FIT_SIDE, 1)
    size = bands[1].shape[0] // step
    g, r = (b[: size * step, : size * step].reshape(size, step, size, step) for b in bands)
    g, r = np.median(g, (1, 3)), np.median(r, (1, 3))
    y, x = (np.mgrid[:size, :size] - (size - 1) / 2) * scale * step
    outer = np.hypot(x, y) > 1.6 * reach
    noise = 1.4826 * float(np.median(np.abs(r[outer] - np.median(r[outer]))))
    g, r = g - np.median(g[outer]), r - np.median(r[outer])
    # East is -x in a FITS image with north up, so a position angle turns towards -x.
    pa = np.radians(job["paDeg"] or 0)
    major = -x * np.sin(pa) + y * np.cos(pa)
    minor = x * np.cos(pa) + y * np.sin(pa)
    # Stars go with the median; only the light joined to the centre is the galaxy's.
    smooth = ndimage.median_filter(r, 3)
    lit, _ = ndimage.label(smooth > 3 * noise)
    galaxy = lit == np.bincount(lit[(np.hypot(x, y) < 0.1 * reach) & (lit > 0)]).argmax()
    lane = (np.abs(minor) < LANE * reach) & (np.abs(major) < reach)
    use = galaxy & (np.hypot(x, y) < 1.3 * reach) & ~lane
    g, r = ndimage.median_filter(g, 3), smooth

    def parts(p, major, minor):
        level, h, q_disc, level_bulge, re, n, q_bulge = p
        disc = np.exp(level) * np.exp(-np.hypot(major, minor / q_disc) / np.exp(h))
        bulge = np.exp(level_bulge) * sersic(np.hypot(major, minor / q_bulge), np.exp(re), n)
        return disc, bulge

    def miss(p):
        disc, bulge = parts(p, major[use], minor[use])
        return np.log(disc + bulge) - np.log(r[use])

    typical = np.log(float(np.median(r[use])))
    # A disc seen this steeply is thin on the sky; a rounder part is the bulge and halo, however
    # round the whole galaxy was catalogued.
    flat = min(job["axisRatio"], 0.25)
    start = [typical, np.log(reach / 5), 0.8 * flat, typical, np.log(reach / 5), 3.0, 0.6]
    low = [-np.inf, np.log(reach / 12), 0.08, -np.inf, np.log(reach / 40), 1.0, 0.4]
    high = [np.inf, np.log(reach / 2), flat, np.inf, np.log(0.4 * reach), 6.0, 1.0]
    found = optimize.least_squares(miss, start, bounds=(low, high), loss="soft_l1", f_scale=0.25).x
    _, h, q_disc, _, re, n, q_bulge = found
    ring = np.geomspace(scale, 4 * reach, 600)
    light = [
        np.exp(found[0]) * q_disc * np.exp(-ring / np.exp(h)),
        np.exp(found[3]) * q_bulge * sersic(ring, np.exp(re), n),
    ]
    flux = [float(np.trapezoid(2 * np.pi * ring * one, ring)) for one in light]
    share = flux[1] / sum(flux)
    models = parts(found, major, minor)
    colours = []
    for own, other in (models, models[::-1]):
        pick = use & (own > other)
        if pick.sum() < 20:
            pick = use
        colours.append(round(float(-2.5 * np.log10(max(np.median(g[pick] / r[pick]), 1e-6))), 3))
    gr, bulge_gr = colours
    source = {"kind": "measured", "from": f"disc and bulge fitted to {survey} g,r in projection: n {n:.1f}, B/T {share:.2f}"}
    value = lambda v, unit=None: {"value": v, "source": source, **({"unit": unit} if unit else {})}
    shells = [{"sigma": s, "share": f, "gr": bulge_gr} for s, f in sersic_gaussians(float(n))]
    return {
        "disc.light": value(round(1 - share, 3), "share"),
        "disc.gr": value(gr),
        "disc.youngShare": value(round(young_share_of(gr), 3)),
        "bulge.light": value(round(share, 3), "share"),
        "bulge.radius": value(round(float(np.exp(re)) / full, 4)),
        "bulge.flattening": value(round(float(q_bulge), 3)),
        "bulge.gr": value(bulge_gr),
        "bulge.shells": value(shells),
        "bar.light": value(0),
    }


def main(jobs_path, work, dust_dir, *ids):
    with open(jobs_path) as handle:
        jobs = [job for job in json.load(handle) if job["route"] in ("spheroid", "inclined")]
    for job in jobs:
        if ids and job["id"] not in ids:
            continue
        route = job["route"]
        measured = os.path.join(dust_dir, job["id"], "measured")
        fit = measure if route == "spheroid" else decompose
        write_extent(job, work, measured)
        out = fit(job, work, radius_arcsec(measured))
        with open(os.path.join(measured, route + ".json"), "w") as handle:
            json.dump(out, handle)
        print(job["id"], {k: out[k]["value"] for k in ("bulge.radius", "bulge.flattening", "bulge.gr")}, out["bulge.gr"]["source"]["from"])


if __name__ == "__main__":
    main(*sys.argv[1:])
