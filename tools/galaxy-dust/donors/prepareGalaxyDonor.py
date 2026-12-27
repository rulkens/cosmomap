#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
prepareGalaxyDonor.py: one donor galaxy's downloads, dust column and light map. Foreground stars
are found in the g,r cutout itself (a donor may hold nothing Gaia-based) plus the seed's hand-drawn
`maskDisc` circles [x, y, radius] in disc units; dust and light are both masked by them.
Usage: uv run --script tools/galaxy-dust/donors/prepareGalaxyDonor.py <rawDir> <id>
"""

import json
import os
import sys
import time
import urllib.request

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import extractGalaxyDust as dust  # noqa: E402
import extractGalaxyLight as light  # noqa: E402

SEED = "data/seeds/galaxy_dust_donors.seed.json"
# Cutout side in pixels, 5% wider than the disc.
SIDE = 700
# A star is this many noise sigmas above its surroundings, at least this share of them (the disc's
# own knots are mostly fainter), and redder in g-r than young clusters are.
STAR_SIGMA, STAR_EXCESS, STAR_COLOUR = 12, 0.6, 0.5
# A Gaia star's halo in arcsec: this per magnitude brighter than the one it vanishes at.
HALO_PER_MAG, HALO_GONE, HALO_MOST = 2.2, 19.5, 14
# Stars brighter than this G, this many disc radii out, are followed this far (pixels) along what
# is lit around them; nearer in, that would take the galaxy with it.
BLEED_MAG, BLEED_CLEAR, BLEED_REACH, BLEED_HALF = 12, 0.25, 36, 5
# A bright star's wings, measured on the Legacy cutouts, end this many arcsec out: WING_ARCSEC at
# magnitude WING_AT, WING_PER_MAG less per magnitude fainter. The halo and profile rules stop short,
# leaving a ring. Inside WING_CLEAR disc radii so wide a hole would take the galaxy.
WING_MAG, WING_AT, WING_ARCSEC, WING_PER_MAG, WING_LEAST, WING_CLEAR = 13, 9, 42, 9, 12, 0.35
# Pixels of a star's radius inside the disc when Gaia states no larger halo.
IN_DISC_MOST = 5
# Gaia's faintest G taken for a star inside the disc.
IN_DISC_FAINTEST = 18


def download(url, path):
    if os.path.exists(path):
        return
    request = urllib.request.Request(url, headers={"User-Agent": "astro-cutout-client/1.0"})
    with urllib.request.urlopen(request, timeout=300) as response, open(path + ".part", "wb") as out:
        while chunk := response.read(1 << 20):
            out.write(chunk)
    os.rename(path + ".part", path)
    print("downloaded", os.path.basename(path), os.path.getsize(path) // 1_000_000, "MB", flush=True)
    time.sleep(2)


def cutout_url(entry):
    scale = 2 * entry["discRadiusPx"] * entry["pixelScaleArcsec"] * 1.05 / SIDE
    return (
        "https://www.legacysurvey.org/viewer/cutout.fits?"
        f"ra={entry['raDeg']}&dec={entry['decDeg']}&layer={entry.get('cutoutLayer', 'ls-dr10')}&pixscale={scale:.4f}&size={SIDE}&bands=gr"
    )


def read_cutout(path):
    with fits.open(path, memmap=False) as hdus:
        return np.nan_to_num(hdus[0].data.astype(np.float32)[:2]), WCS(hdus[0].header).celestial


def star_pixels(entry, path):
    """Foreground stars in the cutout's own pixels."""
    (g, r), wcs = read_cutout(path)
    high_g, high_r = (band - ndimage.median_filter(band, 21) for band in (g, r))
    noise = 1.4826 * np.median(np.abs(high_r)) + 1e-9
    around = r - high_r
    peaks = (high_r == ndimage.maximum_filter(high_r, 7)) & (high_r > STAR_SIGMA * noise)
    peaks &= high_r > STAR_EXCESS * around
    rows, columns = np.nonzero(peaks)
    colour = -2.5 * np.log10(np.maximum(high_g[peaks], 1e-9) / high_r[peaks])
    u, v = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    # The nucleus and the dusty knots round it are compact and red too: in there Gaia decides.
    # Far out in the disc a very bright point is a foreground star whatever its colour.
    lone = (high_r[peaks] > 10 * STAR_SIGMA * noise) & (np.hypot(u, v) > 0.6)
    keep = ((colour > STAR_COLOUR) | lone) & (np.hypot(u, v) > 0.3)
    # A star's wings end where the excess falls into the noise or to a twentieth of its peak.
    yy, xx = np.mgrid[-30:31, -30:31]
    rr = np.hypot(yy, xx)
    rows, columns = rows[keep], columns[keep]
    least = np.zeros(len(rows))
    bleeding, wings = [], []
    pixel = 3600 * np.sqrt(abs(np.linalg.det(wcs.pixel_scale_matrix)))
    # A saturated blue star passes neither test above; Gaia knows it by its motion.
    for spec in (f for f in entry["files"] if f["role"] == "stars"):
        table = os.path.join(os.path.dirname(path), spec["name"])
        stars = np.array(list(dust.real_stars(table))) if os.path.exists(table) else np.empty((0, 3))
        if len(stars):
            x, y = (np.round(a).astype(int) for a in wcs.world_to_pixel_values(stars[:, 0], stars[:, 1]))
            u, v = dust.sky_to_disc(entry, stars[:, 0], stars[:, 1])
            inside = (x >= 0) & (x < r.shape[1]) & (y >= 0) & (y < r.shape[0]) & (np.hypot(u, v) > 0.05)
            # Faint ones over the disc are as likely its own clusters.
            inside &= (stars[:, 2] < IN_DISC_FAINTEST) | (np.hypot(u, v) > 0.6)
            rows, columns = np.append(rows, y[inside]), np.append(columns, x[inside])
            halo = np.clip(HALO_PER_MAG * (HALO_GONE - stars[inside, 2]), 0, HALO_MOST)
            least = np.append(least, halo / pixel)
            saturated = inside & (stars[:, 2] < BLEED_MAG) & (np.hypot(u, v) > BLEED_CLEAR)
            bleeding += zip(y[saturated], x[saturated])
            winged = (stars[:, 2] < WING_MAG) & (np.hypot(u, v) > WING_CLEAR) & (x > -40) & (x < r.shape[1] + 40)
            reach = np.maximum(WING_ARCSEC - WING_PER_MAG * (stars[winged, 2] - WING_AT), WING_LEAST) / pixel
            wings += zip(y[winged], x[winged], reach)
    # Inside the disc a wide wing is the galaxy's own light, unless Gaia's star is bright enough.
    u, v = dust.sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows))
    most = np.where(np.hypot(u, v) < 0.6, np.maximum(least, IN_DISC_MOST), 29)
    mask = np.zeros(r.shape, bool)
    padded = np.pad(high_r, 30)
    for row, column, halo, cap in zip(rows, columns, least, most):
        patch = padded[row : row + 61, column : column + 61]
        floor = max(2 * noise, 0.05 * high_r[row, column])
        radius = next((k for k in range(2, 30) if np.median(patch[(rr >= k) & (rr < k + 1)]) < floor), None)
        # Light that never falls away is the galaxy's own (beside a nucleus, say), unless Gaia knows a
        # star there: then its halo says how far it reaches.
        if radius is None and not halo:
            continue
        # The median filter swallows a big star's own middle, so its wings read as short.
        radius = min(max(radius or 0, round(halo)), 29, round(cap))
        y0, x0 = max(row - 30, 0), max(column - 30, 0)
        window = mask[y0 : row + 31, x0 : column + 31]
        window |= (rr <= radius + 1)[y0 - row + 30 :, x0 - column + 30 :][: window.shape[0], : window.shape[1]]
    ys, xs = np.ogrid[: r.shape[0], : r.shape[1]]
    # Stars and background galaxies no rule here finds: `entry["foreground"]`, each checked by eye
    # against the photo and a catalogue.
    for spot in entry.get("foreground", []):
        x, y = wcs.world_to_pixel_values(spot["raDeg"], spot["decDeg"])
        wings.append((float(y), float(x), spot["radiusArcsec"] / pixel))
    for row, column, radius in wings:
        mask |= (ys - row) ** 2 + (xs - column) ** 2 <= radius**2
    # A saturated star bleeds along the detector, past any circle: take what is lit and joined to
    # it, in a narrow strip each way, so that the galaxy's own light beside it is not followed.
    lit = high_r > STAR_SIGMA * noise
    for row, column in bleeding:
        for tall, wide in ((BLEED_HALF, BLEED_REACH), (BLEED_REACH, BLEED_HALF)):
            strip = np.s_[max(row - tall, 0) : row + tall, max(column - wide, 0) : column + wide]
            mask[strip] |= ndimage.binary_propagation(mask[strip], mask=lit[strip] | mask[strip])
    return mask, wcs


def star_mask(entry, folder, shape):
    """The stars on the disc-plane work grid, in place of the extractor's Gaia mask."""
    pixels, wcs = star_pixels(entry, os.path.join(folder, "gr.fits"))
    x, y = dust.grid()
    column, row = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    mask = ndimage.map_coordinates(pixels.astype(np.uint8), np.array([row, column], np.float32), order=0) > 0
    for cx, cy, radius in entry["maskDisc"]:
        mask |= np.hypot(x - cx, y - cy) < radius
    return mask


def main(raw_dir, galaxy):
    with open(SEED) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == galaxy)
    folder = os.path.join(raw_dir, galaxy)
    os.makedirs(folder, exist_ok=True)
    for spec in entry["files"]:
        download(spec["url"], os.path.join(folder, spec["name"]))
    gr = os.path.join(folder, "gr.fits")
    download(cutout_url(entry), gr)
    dust.foreground_mask = star_mask
    sys.argv = ["extractGalaxyDust", SEED, raw_dir, galaxy]
    dust.main()
    # The step check also fires on bleed trails and sharp arms; `stepSeen` records a cutout looked at.
    if "stepSeen" in entry:
        light.STEP_LIMIT = float("inf")
    light.main(SEED, raw_dir, galaxy, gr)


if __name__ == "__main__":
    main(*sys.argv[1:3])
