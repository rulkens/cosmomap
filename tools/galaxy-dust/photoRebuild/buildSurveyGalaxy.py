#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
buildSurveyGalaxy.py: a disc seen nearly enough face on, from the cutout `chooseSource.py` picked: sky and
stars taken out, the dust column and the light read by the extractors the full-extent galaxies use,
then buildSharpLight. Writes <work>/<id>/derived/guide.json, column.* and survey.json.
Usage: uv run --script tools/galaxy-dust/photoRebuild/buildSurveyGalaxy.py <jobs.json> <work> <dustDir>
       <s4gFeatures.tsv> <id>...
`jobs.json` is routeGalaxyPhotos' list; `<dustDir>/<id>/measured/shape.json` states the bar.
"""

import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
TOOLS = os.path.dirname(HERE)
for folder in (TOOLS, os.path.join(TOOLS, "donors"), os.path.join(TOOLS, "fullExtent")):
    sys.path.insert(0, folder)
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402
import prepareGalaxyDonor as donor  # noqa: E402
import buildFullExtentMaps as extent  # noqa: E402
import buildSharpLight as sharp  # noqa: E402
from fetchCutout import SPAN, SURVEY_NAMES, calibrated_cutout, fetch_gaia  # noqa: E402

STRUCTURES = "data/seeds/galaxy_structures"
# The disc ends where the ring's median r reaches this, mag/arcsec^2, within these multiples of R25.
END_MAG, END_BOUNDS = 25.5, (1.0, 1.8)
# Sky beyond this many R25, as a plane through the medians of blocks this wide (share of the cutout).
SKY_FROM, SKY_BLOCK = 1.7, 1 / 24
# A lane's finest scale and the scale it stands out against, pc.
LANE_PC, AROUND_PC = 60, 1200
# The radial column's scale length in r25: the stars' quarter (Freeman 1970) over 1.8 (Casasola et al. 2017).
DUST_SCALE = 0.45
# A lane stands this many times the local grain in both darkness and colour, over this many beams.
LANE_SIGMA, LANE_BEAMS = 2.0, 3
# A_r / E(g-r) of a Milky-Way-like dust.
REDDENING = 2.3
# A survey's seeing, arcsec.
SEEING = 1.4
# The document's mean Av, the radial column's weight beside the lanes, and the lanes' ceiling over it.
MEAN_AV, BROAD_SHARE, PEAK = 0.45, 0.6, 3.0


def entry_of(job, distance, radius, scale):
    q = job["axisRatio"]
    return {
        "id": job["id"],
        "galaxy": job["name"],
        "raDeg": job["raDeg"],
        "decDeg": job["decDeg"],
        # An oblate disc of intrinsic axis ratio 0.2.
        "inclinationDeg": round(float(np.degrees(np.arccos(np.sqrt(np.clip((q * q - 0.04) / 0.96, 0, 1))))), 1),
        "positionAngleDeg": job["paDeg"] or 0,
        "distanceMpc": distance,
        "r25Arcsec": job["radiusArcsec"],
        "pixelScaleArcsec": scale,
        "discRadiusPx": round(radius / scale),
        # Twice the light map's rings where a cell half way out still spans the seeing.
        "mapRings": 768 if np.pi * radius / 768 > SEEING else 384,
        "method": "optical-attenuation",
        # `starless.fits` is what the light is read from.
        "starless": True,
        "maskDisc": [],
        "files": [{"name": "gr.fits", "role": "image"}, {"name": "gaia.tsv", "role": "stars"}],
    }


def take_sky(band, x, y, r25):
    """The band without the plane its empty surroundings lie on; blocks with stars weigh nothing."""
    step = int(band.shape[0] * SKY_BLOCK)
    rows = []
    for j in range(0, band.shape[0] - step + 1, step):
        for i in range(0, band.shape[1] - step + 1, step):
            cell = (slice(j, j + step), slice(i, i + step))
            if np.hypot(x[cell], y[cell]).min() > SKY_FROM * r25:
                rows.append((x[cell].mean(), y[cell].mean(), np.median(band[cell])))
    px, py, level = np.array(rows).T
    basis = np.c_[np.ones(px.size), px, py]
    keep = np.ones(px.size, bool)
    for _ in range(4):
        plane = np.linalg.lstsq(basis[keep], level[keep], rcond=None)[0]
        miss = level - basis @ plane
        keep = np.abs(miss) < 2.5 * 1.4826 * np.median(np.abs(miss - np.median(miss))) + 1e-9
    return band - (plane[0] + plane[1] * x + plane[2] * y).astype(np.float32)


def disc_end(job, r, scale, inclination, pa):
    """The radius (arcsec) where the ring's median reaches END_MAG."""
    size = r.shape[0]
    rows, columns = np.mgrid[0:size, 0:size]
    east, north = -(columns - (size - 1) / 2) * scale, (rows - (size - 1) / 2) * scale
    major = east * np.sin(pa) + north * np.cos(pa)
    minor = east * np.cos(pa) - north * np.sin(pa)
    radius = np.hypot(major, minor / max(np.cos(inclination), 0.3))
    limit = 10 ** ((22.5 - END_MAG) / 2.5) * scale * scale
    low, high = (bound * job["radiusArcsec"] for bound in END_BOUNDS)
    edges = np.linspace(low, high, 17)
    for inner, outer in zip(edges[:-1], edges[1:]):
        ring = r[(radius >= inner) & (radius < outer)]
        if np.median(ring) < limit:
            return float(inner)
    return float(high)


def smoothed(value, good, sigma):
    """A Gaussian of the good pixels alone, so it fills the others from their surroundings."""
    total = ndimage.gaussian_filter(np.where(good, value, 0), sigma)
    weight = ndimage.gaussian_filter(good.astype(np.float32), sigma)
    return np.where(weight > 1e-3, total / np.maximum(weight, 1e-3), 0).astype(np.float32)


def local_median(value, work_pc):
    step = 8
    size = max(int(AROUND_PC / work_pc / step), 3)
    low = ndimage.median_filter(value[::step, ::step], size)
    return ndimage.zoom(low, value.shape[0] / low.shape[0], order=1)


def around(value, work_pc):
    """What a lane stands out from. Within AROUND_PC of the nucleus the light falls faster than any
    lane dims it, so a lane there is darker than its ring and not than its square: the ring's median."""
    level = local_median(value, work_pc)
    x, y = dust.grid()
    reach = AROUND_PC / work_pc / dust.WORK
    radius = np.hypot(x, y)
    inner = radius < reach
    edges = np.linspace(0, reach, max(int(reach * dust.WORK * work_pc / LANE_PC), 4))
    ring = np.digitize(radius[inner], edges[1:-1])
    middles = ndimage.median(value[inner], ring, np.arange(len(edges) - 1))
    level[inner] = np.interp(radius[inner], (edges[:-1] + edges[1:]) / 2, middles)
    return level


def redder_and_darker(entry, folder, starless, work_pc):
    """Where the disc is both redder and darker than round about by more than its own grain, mag:
    only dust does both, and only there may the light be divided by it."""
    bands = []
    with fits.open(starless, memmap=False) as hdus:
        for name, band in zip("gr", hdus[0].data):
            fits.writeto(os.path.join(folder, name + ".fits"), band, hdus[0].header, overwrite=True)
            one = {**entry, "files": [{"name": name + ".fits", "role": "image"}]}
            bands.append(dust.deproject(one, folder))
    (g, covered), (r, _) = bands
    floor = 3 * dust.noise_sigma(r, covered) + 1e-9
    psf = light.PSF_ARCSEC / (entry["discRadiusPx"] * entry["pixelScaleArcsec"]) * dust.WORK
    sigma = max(psf, LANE_PC / work_pc)

    def magnitudes(width):
        a, b = (np.maximum(smoothed(band, covered, width), floor) for band in (g, r))
        return -2.5 * np.log10(b), -2.5 * np.log10(a / b)

    above, grain = [], []
    for fine, wide in zip(magnitudes(sigma), magnitudes(2 * sigma)):
        above.append(fine - around(fine, work_pc))
        # White noise through a Gaussian less one twice as wide keeps 0.67 of its spread.
        grain.append(1.4826 * local_median(np.abs(fine - wide), work_pc) / 0.67)
    dim, colour = above
    seen = (dim > LANE_SIGMA * grain[0]) & (colour > LANE_SIGMA * grain[1])
    labels, count = ndimage.label(seen)
    # A Gaussian beam's area is 2 pi sigma^2.
    big = np.r_[False, ndimage.sum_labels(seen, labels, np.arange(1, count + 1)) > LANE_BEAMS * 2 * np.pi * sigma**2]
    lanes = np.maximum(np.minimum(dim, REDDENING * colour), 0) * ndimage.gaussian_filter(big[labels].astype(np.float32), sigma)
    return lanes * np.clip(r / floor - 1, 0, 1)


def photo_column(entry, folder, starless):
    """A smooth radial column and the lanes the photo shows. Nothing else: dust the photo does not
    show would have to be divided out of the light, and the renderer does not put it back in place."""
    work_pc = entry["distanceMpc"] * 1e6 / 206265 * entry["pixelScaleArcsec"] * entry["discRadiusPx"] / dust.WORK
    lanes = redder_and_darker(entry, folder, starless, work_pc)
    x, y = dust.grid()
    radius = np.hypot(x, y)
    radial = np.exp(-radius / DUST_SCALE)
    radial /= float(radial[radius <= 1].mean())
    # Lanes are in mag, which is the column's unit times the disc's mean Av.
    return (BROAD_SHARE * radial + np.minimum(lanes / MEAN_AV, PEAK)).astype(np.float32)


def relax(image, holes, rounds=400):
    """`image` with each hole's pixels settled to their neighbours' mean, box by box: a star's hole
    filled flat shows as a disc on the galaxy's slope."""
    out = image.copy()
    labels, _ = ndimage.label(holes)
    for box in ndimage.find_objects(labels):
        around = tuple(slice(max(s.start - 1, 0), s.stop + 1) for s in box)
        patch, hole = out[around], holes[around]
        for _ in range(rounds):
            patch[hole] = ndimage.uniform_filter(patch, 3, mode="nearest")[hole]
    return out


def read_cutout(job, work, dust_dir, folder):
    """The cutout with sky and stars out: its seed entry, image, extractor coverage and survey."""
    galaxy = job["id"]
    derived = os.path.join(folder, "derived")
    with open(os.path.join(dust_dir, galaxy, "measured", "magnitude.json")) as handle:
        distance = float(json.load(handle)["luminosity"]["source"]["from"].split(" at ")[1].split(" Mpc")[0])
    cube, wcs, survey = calibrated_cutout(job, work, folder)
    scale = SPAN * job["radiusArcsec"] / cube.shape[1]
    at = (np.arange(cube.shape[1]) - (cube.shape[1] - 1) / 2) * scale
    x, y = np.meshgrid(at, at)
    cube = [take_sky(band, x, y, job["radiusArcsec"]) for band in cube]
    entry = entry_of(job, distance, job["radiusArcsec"], scale)
    full = disc_end(job, cube[1], scale, dust.map_inclination(entry), np.radians(entry["positionAngleDeg"]))
    entry["discRadiusPx"] = round(full / scale)

    # Only the disc and a margin: the extractors read their sky just outside it.
    half = min(cube[0].shape[0] // 2, int(1.15 * full / scale))
    middle = cube[0].shape[0] // 2
    window = slice(middle - half, middle + half)
    header = wcs[window, window].to_header()
    with open("data/seeds/galaxy_foreground.seed.json") as handle:
        entry["foreground"] = json.load(handle).get(galaxy, [])
    gr = os.path.join(folder, "gr.fits")
    fits.writeto(gr, np.stack([band[window, window] for band in cube]), header, overwrite=True)
    # The columns the donors' star mask reads.
    columns = "RA_ICRS,DE_ICRS,Gmag,Plx,e_Plx,pmRA,e_pmRA,pmDE,e_pmDE"
    fetch_gaia(job, columns, 1.3 * full, os.path.join(folder, "gaia.tsv"))
    with open(os.path.join(folder, "seed.json"), "w") as handle:
        json.dump([entry], handle)

    dust.foreground_mask = donor.star_mask
    _, covered, _, _ = dust.extract(entry, folder)
    pixels, _ = donor.star_pixels(entry, gr)
    starless = os.path.join(derived, "starless.fits")
    with fits.open(gr, memmap=False) as hdus:
        for band in hdus[0].data[:2]:
            band[...] = relax(dust.fill(band, ~pixels), pixels)
        hdus[0].writeto(starless, overwrite=True)
    return entry, starless, covered, survey


def light_guide(work, dust_dir, features, galaxy, starless):
    """`<work>/<id>`'s seed, column and starless g,r to derived/guide.json."""
    folder = os.path.join(work, galaxy)
    derived = os.path.join(folder, "derived")
    dust.foreground_mask = lambda _entry, _folder, size: np.zeros(size, bool)
    light.RINGS, light.AZ = extent.LIGHT_GRID
    light.STEP_LIMIT = float("inf")
    light.main(os.path.join(folder, "seed.json"), work, galaxy, starless)
    extent.pool_colour(os.path.join(derived, "light.json"))
    with open(os.path.join(derived, "light.json")) as handle:
        guide = json.load(handle)
    presets = os.path.join(work, "presets")
    os.makedirs(presets, exist_ok=True)
    with open(os.path.join(presets, galaxy + ".json"), "w") as handle:
        json.dump({"p": {"shared": {}}, "f": {"lightGuide": guide}}, handle)
    measured = os.path.join(folder, "measured")
    os.makedirs(measured, exist_ok=True)
    with open(os.path.join(dust_dir, galaxy, "measured", "shape.json")) as handle:
        shape = handle.read()
    with open(os.path.join(measured, "shape.json"), "w") as handle:
        handle.write(shape)
    built = sharp.build(work, work, STRUCTURES, features, galaxy)
    with open(os.path.join(derived, "guide.json"), "w") as handle:
        json.dump(built["f"]["lightGuide"], handle)


def build(job, work, dust_dir, features):
    galaxy = job["id"]
    folder = os.path.join(work, galaxy)
    derived = os.path.join(folder, "derived")
    os.makedirs(derived, exist_ok=True)
    entry, starless, covered, survey = read_cutout(job, work, dust_dir, folder)

    column = photo_column(entry, folder, starless)
    x, y = dust.grid()
    disc = np.hypot(x, y) <= 1
    share = float(covered[disc].mean())
    polar, mask, _, _ = dust.to_polar(column, disc, np.zeros(column.shape, np.uint8), False)
    polar.tofile(os.path.join(derived, "column.f32"))
    mask.tofile(os.path.join(derived, "coverage.u8"))
    with open(os.path.join(derived, "column.json"), "w") as handle:
        json.dump({"az": dust.AZ, "rings": dust.RINGS, "rMin": dust.R_MIN, "rMax": dust.R_MAX}, handle)

    light_guide(work, dust_dir, features, galaxy, starless)
    report = {"fullArcsec": round(entry["discRadiusPx"] * entry["pixelScaleArcsec"], 1), "r25Arcsec": job["radiusArcsec"], "dustCovered": round(share, 2), "survey": SURVEY_NAMES[survey]}
    with open(os.path.join(derived, "survey.json"), "w") as handle:
        json.dump(report, handle)
    print(galaxy, report, flush=True)


def main(jobs_path, work, dust_dir, features, *ids):
    with open(jobs_path) as handle:
        jobs = {job["id"]: job for job in json.load(handle)}
    for galaxy in ids:
        build(jobs[galaxy], work, dust_dir, features)


if __name__ == "__main__":
    main(*sys.argv[1:])
