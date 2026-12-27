"""
fetch_cutout: a routed galaxy's g,r cutout, four full radii across, from one of the surveys; and the
Gaia stars over it, which every survey is calibrated and cleaned with.
"""

import http.client
import json
import os
import time
import urllib.parse
import urllib.request

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS

from galacticReddening import green_gain
from levelSeams import level_colour, level_seams

SURVEY_NAMES = {"legacy": "Legacy Surveys", "sdss": "SDSS DR9", "panstarrs": "Pan-STARRS DR1", "skymapper": "SkyMapper"}
SURVEYS = tuple(SURVEY_NAMES)
# Pixels across at most, the pixel a picture's seeing asks for, and the side in full radii: the sky
# is read beyond 1.6 of them.
SIDE_MOST, PIXEL_ARCSEC, SPAN, TRIES = 3000, 1.2, 4.4, 4
# North of this the Legacy DR9 release holds the deeper northern cameras.
NORTH_DEC = 32.4
# CDS sky surveys, by band.
HIPS = {
    "sdss": "CDS/P/SDSS9/{}",
    "panstarrs": "CDS/P/PanSTARRS/DR1/{}",
    "skymapper": "CDS/P/skymapper-{}",
}
AGENT = {"User-Agent": "astro-cutout-client/1.0"}


def download(url, path):
    if os.path.exists(path):
        return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    request = urllib.request.Request(url, headers=AGENT)
    for attempt in range(1, TRIES + 1):
        try:
            with urllib.request.urlopen(request, timeout=120) as response, open(path + ".part", "wb") as out:
                out.write(response.read())
            break
        # The servers often drop a large cutout part way.
        except (OSError, http.client.IncompleteRead):
            if attempt == TRIES:
                raise
            time.sleep(10 * attempt)
    os.rename(path + ".part", path)
    return path


def side_of(job):
    return min(SIDE_MOST, int(SPAN * job["radiusArcsec"] / PIXEL_ARCSEC) // 2 * 2)


def fetch_cutout(job, folder, survey="legacy", side=None):
    """A (2, side, side) FITS of g and r with its sky coordinates."""
    side = side or side_of(job)
    path = os.path.join(folder, f"{job['id']}-{survey}-{side}.fits")
    if os.path.exists(path):
        return path
    scale = SPAN * job["radiusArcsec"] / side
    if survey == "legacy":
        layer = "ls-dr9" if job["decDeg"] > NORTH_DEC else "ls-dr10"
        return download(
            "https://www.legacysurvey.org/viewer/cutout.fits?"
            f"ra={job['raDeg']}&dec={job['decDeg']}&layer={layer}&pixscale={scale:.4f}&size={side}&bands=gr",
            path,
        )
    bands = []
    for band in "gr":
        query = urllib.parse.urlencode({
            "hips": HIPS[survey].format(band.upper() if survey == "skymapper" else band),
            "width": side, "height": side, "fov": SPAN * job["radiusArcsec"] / 3600,
            "ra": job["raDeg"], "dec": job["decDeg"], "projection": "TAN", "format": "fits",
        })
        single = download(
            "https://alasky.cds.unistra.fr/hips-image-services/hips2fits?" + query, f"{path}.{band}"
        )
        with fits.open(single, memmap=False) as hdus:
            bands.append(hdus[0].data.astype(np.float32))
            header = hdus[0].header
        os.remove(single)
    fits.writeto(path, np.stack(bands), header)
    return path


def calibrated_cutout(job, work, folder):
    """The chosen survey's g,r cutout in nanomaggies a pixel, the Milky Way's reddening out, its sky
    coordinates and name."""
    with open(os.path.join(folder, "measured", "source.json")) as handle:
        source = json.load(handle)
    survey = source["survey"]
    with fits.open(fetch_cutout(job, os.path.join(work, "cutouts"), survey), memmap=False) as hdus:
        cube = np.nan_to_num(hdus[0].data.astype(np.float32)[:2])
        wcs = WCS(hdus[0].header).celestial
    # The zero points were read on a smaller cutout of the same surface brightness.
    finer = (cube.shape[1] / source["side"]) ** 2
    pixel = SPAN * job["radiusArcsec"] / cube.shape[1]
    for band, zero in zip(cube, source["scores"][survey]["zero"]):
        band /= zero * finer
        band[...], directions = level_seams(band, pixel, job)
        if directions:
            print(job["id"], "levelled the mosaic's strips along normals", directions, flush=True)
    if directions:
        cube[0] = level_colour(cube, pixel, job, directions[0])
    cube[0] *= green_gain(job["id"], survey)
    return cube, wcs, survey


def fetch_gaia(job, columns, radius, path):
    """Gaia DR3 to G 20.5 within `radius` arcsec of the galaxy, as VizieR's table."""
    return download(
        "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=I%2F355%2Fgaiadr3&-c="
        + urllib.parse.quote_plus(f"{job['raDeg']} {job['decDeg']:+}")
        + f"&-c.rs={radius:.0f}&-out={urllib.parse.quote_plus(columns)}&Gmag=%3C20.5&-out.max=100000",
        path,
    )


def gaia_stars(job, folder, radius):
    """Gaia DR3 to G 20.5 round the galaxy; `foreground` marks a measured parallax or motion."""
    columns = "RA_ICRS,DE_ICRS,Gmag,BP-RP,Plx,e_Plx,pmRA,e_pmRA,pmDE,e_pmDE"
    path = fetch_gaia(job, columns, radius, os.path.join(folder, "stars.tsv"))
    stars = []
    with open(path) as handle:
        for line in handle:
            cells = line.rstrip("\n").split("\t")
            if len(cells) != 10:
                continue
            try:
                ra, dec, g = (float(c) for c in cells[:3])
            except ValueError:
                continue
            number = [float(c) if c.strip() else None for c in cells[3:]]
            moving = any(
                value is not None and error and abs(value) > 4 * error
                for value, error in zip(number[1::2], number[2::2])
            )
            bprp = number[0] if number[0] is not None else float("nan")
            stars.append({"ra": ra, "dec": dec, "g": g, "bprp": bprp, "foreground": moving})
    return stars
