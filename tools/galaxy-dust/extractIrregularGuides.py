#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "astropy-healpix", "pillow"]
# ///
"""
extractIrregularGuides.py: light and dust guides of the irregulars LMC, SMC, NGC 4449 and IC 10
in one disc frame centred on the old light: square 512 maps, the polar light guide and the dust
column for the guide writer. Needs extractGalaxyDust.py's column first. Sources and licences:
SOURCES below; a result records whether its light may ship.
LICENCE LIMIT: the LMC and SMC light is Gaia member stars (CC BY-NC) and DSS2 is CC BY-NC-SA.
Neither may be committed or shipped; keep <rawDir> under data/raw, which git ignores.
Usage: uv run --script tools/galaxy-dust/extractIrregularGuides.py <seed.json> <rawDir> <id>... [--source=gaia|sdss9|dss2]
"""

import csv
import glob
import json
import math
import os
import sys
import time
import urllib.parse
import urllib.request

import astropy.units as u
import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from astropy_healpix import HEALPix
from PIL import Image, ImageDraw
from scipy import ndimage

import extractGalaxyDust as dust
from extractGalaxyLight import AZ, RINGS, TAU_MEAN

# The licence of the light each source gives, and whether a shipped file may hold it.
SOURCES = {
    "gaia": {
        "licence": "CC BY-NC 3.0 IGO (Gaia data licence)",
        "credit": "ESA/Gaia/DPAC, Gaia DR3, gea.esac.esa.int",
        "shippable": False,
    },
    "sdss9": {
        "licence": "SDSS image-use policy (CC BY); CDS HiPS layer ODbL-1.0",
        "credit": "Sloan Digital Sky Survey; HiPS by CDS (CDS/P/SDSS9/g, r)",
        "shippable": True,
    },
    "dss2": {
        "licence": "CC BY-NC-SA 4.0 (archive.stsci.edu/dss/copyright.html); CDS HiPS layer ODbL-1.0",
        "credit": "Digitized Sky Survey, STScI/NASA; HiPS by CDS (CDS/P/DSS2/blue, red)",
        "shippable": False,
    },
}
# Default source per galaxy. DSS2 is the other source for the Clouds, where SDSS has no sky.
DEFAULT_SOURCE = {"lmc": "gaia", "smc": "gaia", "ngc4449": "sdss9", "ic10": "dss2"}
BANDS = {"sdss9": ("CDS/P/SDSS9/g", "CDS/P/SDSS9/r"), "dss2": ("CDS/P/DSS2/blue", "CDS/P/DSS2/red")}
# Cutout width in degrees; 1200 px for the small galaxies, 2400 for the Clouds.
FIELD = {"lmc": 10.0, "smc": 6.5, "ngc4449": 0.22, "ic10": 0.3}
# Milky Way globular clusters in front of the SMC: (ra, dec, radius), degrees.
CLUSTERS = {"smc": ((6.0236, -72.0813, 0.4), (15.8094, -70.8489, 0.15))}
# Mean proper motion (ra cos dec, dec) and the radius kept, mas/yr; search cone, degrees.
MOTION = {"lmc": (1.86, 0.37, 1.0, 6.0), "smc": (0.72, -1.23, 0.8, 3.8)}
# TAP may refuse a crowded or anonymous query; each HEALPix cell is asked for and cached alone.
TAP = "https://gea.esac.esa.int/tap-server/tap/sync"
CUTOUT = "https://alasky.cds.unistra.fr/hips-image-services/hips2fits"
AGENT = {"User-Agent": "astro-client"}

N, BINS, RMIN = 512, 128, 0.02
# The bins reach past the disc, so a re-centred map has no cut edge.
REACH = int(1.5 * BINS)
TAU_CAP = 2.5
grid = (np.arange(N) + 0.5) / N * 2 - 1
X, Y = np.meshgrid(grid, grid)  # column = disc x, row = disc z


def download(url, path, data=None):
    if os.path.exists(path):
        return path
    for attempt in range(4):
        try:
            body = urllib.request.urlopen(urllib.request.Request(url, data, AGENT), timeout=300).read()
            break
        except OSError:
            if attempt == 3:
                raise
            time.sleep(20)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as handle:
        handle.write(body)
    return path


def query(adql, path):
    body = {"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "csv", "QUERY": adql}
    return download(TAP, path, urllib.parse.urlencode(body).encode())


def member_cells(entry, gid, cache):
    """Gaia DR3 member flux per disc-plane bin, young (bp-rp < 0.6) or old."""
    pmx, pmy, radius, cone = MOTION[gid]
    pa = math.radians(entry["positionAngleDeg"])
    inc = dust.map_inclination(entry)
    size = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 3600
    ra0, dec0 = entry["raDeg"], entry["decDeg"]
    east = f"((ra-({ra0}))*{math.cos(math.radians(dec0))})"
    north = f"(dec-({dec0}))"
    x = f"(({east}*{math.sin(pa)}+{north}*{math.cos(pa)})/{size})"
    y = f"(-({east}*{math.cos(pa)}-{north}*{math.sin(pa)})/{size * math.cos(inc)})"
    cells = HEALPix(nside=32, order="nested").cone_search_lonlat(ra0 * u.deg, dec0 * u.deg, cone * u.deg)
    span = 2**35 * 4**7  # source_id numbers a level-12 HEALPix cell; 4**7 of them make ours
    for cell in sorted(int(v) for v in cells):
        query(
            f"SELECT ix, iy, blue, SUM(f) AS flux FROM (SELECT FLOOR({x}*{BINS}) AS ix, FLOOR({y}*{BINS}) AS iy, "
            f"FLOOR(bp_rp/0.6-1000)+1000 AS blue, phot_g_mean_flux AS f FROM gaiadr3.gaia_source "
            f"WHERE source_id>={cell * span} AND source_id<{(cell + 1) * span} AND phot_g_mean_mag<19 "
            f"AND parallax<0.2 AND POWER(pmra-({pmx}),2)+POWER(pmdec-({pmy}),2)<{radius**2} "
            "AND bp_rp IS NOT NULL) AS t GROUP BY ix, iy, blue",
            f"{cache}/gaia/{cell}.csv",
        )


def gaia_maps(entry, gid, cache, x, y):
    """Member-star flux sampled at disc points (x, y)."""
    member_cells(entry, gid, cache)
    young, old = np.zeros((2 * REACH, 2 * REACH)), np.zeros((2 * REACH, 2 * REACH))
    for path in glob.glob(f"{cache}/gaia/*.csv"):
        with open(path) as handle:
            for row in csv.DictReader(handle):
                i, j = int(float(row["ix"])) + REACH, int(float(row["iy"])) + REACH
                if 0 <= i < 2 * REACH and 0 <= j < 2 * REACH:
                    (young if float(row["blue"]) <= 0 else old)[j, i] += float(row["flux"])
    out = []
    for raw, sigma in ((young, 0.8), (old, 1.6)):
        # Single supergiants outshine a whole bin: cap them before smoothing.
        raw = np.minimum(raw, 3 * ndimage.median_filter(raw, 5) + np.percentile(raw[raw > 0], 60))
        at = np.array([y * BINS + REACH - 0.5, x * BINS + REACH - 0.5])
        out.append(ndimage.map_coordinates(ndimage.gaussian_filter(raw, sigma), at, order=1, cval=0))
    return out


def foreground(entry, gid, cache):
    """(ra, dec, G) of stars with a real parallax or motion, to mask them. Masks only: no light."""
    if gid in MOTION:
        return []
    radius = FIELD[gid] / 2**0.5
    path = query(
        f"SELECT ra,dec,phot_g_mean_mag FROM gaiadr3.gaia_source WHERE 1=CONTAINS(POINT(ra,dec),"
        f"CIRCLE({entry['raDeg']},{entry['decDeg']},{radius})) AND phot_g_mean_mag<21 AND "
        "(parallax_over_error>5 OR pm/SQRT(pmra_error*pmra_error+pmdec_error*pmdec_error)>5)",
        f"{cache}/foreground.csv",
    )
    with open(path) as handle:
        return [tuple(float(v) for v in row.values()) for row in csv.DictReader(handle)]


def photo_maps(entry, gid, source, cache, x, y):
    """Two bands: young is the blue excess over the old population's colour, old is the red band."""
    width = 2400 if gid in MOTION else 1200
    stars = foreground(entry, gid, cache)
    bands = []
    for hips in BANDS[source]:
        where = {
            "hips": hips,
            "ra": entry["raDeg"],
            "dec": entry["decDeg"],
            "fov": FIELD[gid],
            "width": width,
            "height": width,
            "projection": "TAN",
            "format": "fits",
        }
        path = download(
            f"{CUTOUT}?{urllib.parse.urlencode(where)}", f"{cache}/{source}-{hips.split('/')[-1]}.fits"
        )
        with fits.open(path) as hdus:
            data, wcs = hdus[0].data.astype(np.float32), WCS(hdus[0].header).celestial
        bad = ~np.isfinite(data)
        data = np.nan_to_num(data)
        yy, xx = np.ogrid[: data.shape[0], : data.shape[1]]
        cx, cy = wcs.world_to_pixel_values(entry["raDeg"], entry["decDeg"])
        holes = []
        for ra, dec, mag in stars:
            px, py = wcs.world_to_pixel_values(ra, dec)
            # Gaia gives compact knots of the galaxy itself spurious motions: faint and central ones stay.
            if mag > 19.5 or (mag > 16 and math.hypot(px - cx, py - cy) < 120):
                continue
            holes.append((px, py, min(30.0, max(3.5, 3.5 * 1.35 ** (16 - mag)))))
        for ra, dec, radius in CLUSTERS.get(gid, ()):
            holes.append((*wcs.world_to_pixel_values(ra, dec), radius / FIELD[gid] * width))
        for px, py, radius in holes:
            r, px, py = int(radius) + 1, int(px), int(py)
            if -r < px < data.shape[1] + r and -r < py < data.shape[0] + r:
                sl = (slice(max(py - r, 0), max(py + r + 1, 0)), slice(max(px - r, 0), max(px + r + 1, 0)))
                bad[sl] |= (yy[sl[0], :] - py) ** 2 + (xx[:, sl[1]] - px) ** 2 <= radius**2
        # A masked pixel takes the Gaussian mean of its unmasked neighbours, widening until it has some.
        filled, todo = data.copy(), bad.copy()
        for sigma in (4, 10, 25, 60):
            weight = ndimage.gaussian_filter((~bad).astype(np.float32), sigma)
            near = ndimage.gaussian_filter(np.where(bad, 0, data), sigma) / np.maximum(weight, 1e-6)
            take = todo & (weight > 0.15)
            filled[take], todo[take] = near[take], False
        data = ndimage.median_filter(filled, 9 if gid in MOTION else 3)
        edge = np.r_[data[:40].ravel(), data[-40:].ravel(), data[:, :40].ravel(), data[:, -40:].ravel()]
        data -= np.median(edge)
        px, py = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
        bands.append(np.maximum(ndimage.map_coordinates(data, np.array([py, px]), order=1, cval=0), 0))
    blue, red = bands
    disc = (np.hypot(x, y) < 0.8) & (red > np.percentile(red, 60))
    colour = np.percentile(blue[disc] / np.maximum(red[disc], 1e-9), 15)
    return [np.maximum(blue - colour * red, 0), red * min(colour, 1.0)]


def dust_at(folder, x, y):
    """The measured column and its coverage at disc points of the seed's own frame."""
    with open(f"{folder}/column.json") as handle:
        j = json.load(handle)
    shape = (j["rings"], j["az"])
    column = np.fromfile(f"{folder}/column.f32", np.float32).reshape(shape)
    covered = np.fromfile(f"{folder}/coverage.u8", np.uint8).reshape(shape) > 0
    r = np.hypot(x, y)
    ring = np.clip(
        (1 - np.log(np.maximum(r, 1e-6)) / math.log(j["rMin"])) * j["rings"] - 0.5, 0, j["rings"] - 1
    )
    az = (np.arctan2(y, x) % (2 * math.pi)) / (2 * math.pi) * j["az"] - 0.5
    at = np.array([ring, az])
    value = ndimage.map_coordinates(column * covered, at, order=1, mode="grid-wrap")
    seen = ndimage.map_coordinates(covered.astype(np.float32), at, order=1, mode="grid-wrap")
    return np.where(seen > 0.5, value / np.maximum(seen, 1e-6), 0), (seen > 0.5) & (r <= 1)


def dered(values, dust, covered, depth):
    # Small unmeasured patches (saturated nuclei, masked stars) take their surroundings' column,
    # or they would stand out as undereddened spots.
    near = ndimage.gaussian_filter(np.where(covered, dust, 0), 8) / np.maximum(
        ndimage.gaussian_filter(covered.astype(float), 8), 1e-6
    )
    mean = max(dust[covered & (np.hypot(X, Y) < 0.7)].mean(), 1e-9)
    tau_v = np.where(covered, dust, near) / mean
    tau = np.clip(depth * TAU_MEAN * tau_v, 1e-3, TAU_CAP)
    return values * tau / (1 - np.exp(-tau))


def build(entry, gid, raw_dir, source):
    folder = os.path.join(raw_dir, gid)
    derived = os.path.join(folder, "derived")
    cache = os.path.join(folder, "guides-src")

    def maps(x, y):
        if source == "gaia":
            return gaia_maps(entry, gid, cache, x, y)
        return photo_maps(entry, gid, source, cache, x, y)

    young, old = maps(X, Y)
    # Centre on the old light: iterate the centroid inside a shrinking aperture.
    du = dv = 0.0
    for aperture in (0.8, 0.6, 0.5, 0.45, 0.45, 0.45):
        weight = old * (np.hypot(X - du, Y - dv) < aperture)
        du, dv = (weight * X).sum() / weight.sum(), (weight * Y).sum() / weight.sum()
    young, old = maps(X + du, Y + dv)
    if source != "gaia":
        # The blue excess of two plates is noisier than either.
        young = ndimage.gaussian_filter(young, 1.5)
    dust, covered = dust_at(derived, X + du, Y + dv)
    inside = np.hypot(X, Y) <= 1
    young, old = [np.where(inside, m, 0) for m in (young, old)]
    young, old = dered(young, dust, covered, 1.1), dered(old, dust, covered, 0.75)
    total = (young + old).mean()
    young, old = young / total, old / total

    out = os.path.join(derived, "irregular" if source == DEFAULT_SOURCE[gid] else f"irregular-{source}")
    os.makedirs(out, exist_ok=True)
    dust = np.where(covered, dust / max(dust[covered].mean(), 1e-9), 0)
    for name, m in (("young", young), ("old", old), ("dust", dust)):
        m.astype(np.float32).tofile(f"{out}/{name}.f32")
    covered.astype(np.uint8).tofile(f"{out}/dust-coverage.u8")

    # Polar dust, in the extractor's own layout so the existing guide writer takes it.
    radius = RMIN ** (1 - (np.arange(512) + 0.5) / 512)
    angle = (np.arange(1536) + 0.5) * 2 * math.pi / 1536
    px, py = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    column, seen = dust_at(derived, px + du, py + dv)
    (column / max(column[seen].mean(), 1e-9) * seen).astype(np.float32).tofile(f"{out}/column.f32")
    seen.astype(np.uint8).tofile(f"{out}/coverage.u8")
    json.dump({"az": 1536, "rings": 512, "rMin": RMIN, "rMax": 1.0}, open(f"{out}/column.json", "w"))

    # Polar light: each cell is the mean of the square over its area (5 x 5 samples).
    k = 5
    radius = RMIN ** (1 - (np.arange(RINGS * k) + 0.5) / (RINGS * k))
    angle = (np.arange(AZ * k) + 0.5) * 2 * math.pi / (AZ * k)
    px, py = np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))
    at = np.array([(py + 1) / 2 * N - 0.5, (px + 1) / 2 * N - 0.5])
    light = {"az": AZ, "rings": RINGS, "rMin": RMIN}
    for name, m in (("young", young), ("old", old)):
        cells = ndimage.map_coordinates(m, at, order=1, mode="nearest").reshape(RINGS, k, AZ, k).mean((1, 3))
        top = float(np.percentile(cells, 99.9))
        light[name + "Max"] = top
        light[name] = np.round(255 * np.sqrt(np.clip(cells / top, 0, 1))).astype(int).ravel().tolist()
    json.dump(light, open(f"{out}/light.json", "w"))

    young_share = float(young.sum() / (young + old).sum())
    # Alignment: does young light sit on the dust better as delivered than under any flip or turn?
    keep = inside & covered

    def corr(m):
        a, b = ndimage.gaussian_filter(m, 6), ndimage.gaussian_filter(dust, 6)
        ring = np.minimum((np.hypot(X, Y) * 20).astype(int), 19)
        for q in (a, b):
            for i in range(20):
                sel = keep & (ring == i)
                if sel.any():
                    q[sel] -= q[sel].mean()
        return float(np.corrcoef(a[keep], b[keep])[0, 1])

    turns = [np.rot90(young, n) for n in range(4)] + [np.rot90(young[:, ::-1], n) for n in range(4)]
    scores = [corr(m) for m in turns]
    json.dump(
        {
            "size": N,
            "extent": [-1, 1],
            "rows": "disc z",
            "columns": "disc x",
            "youngShare": young_share,
            "centreOffsetFromSeed": [float(du), float(dv)],
            "youngDustCorrelation": scores[0],
            "bestOtherOrientation": max(scores[1:]),
            "source": source,
            **SOURCES[source],
        },
        open(f"{out}/square.json", "w"),
        indent=1,
    )

    top = np.percentile((young + old)[inside], 99.5)

    def grey(m, t):
        return (np.clip(m / t, 0, 1) ** 0.5 * 255).astype(np.uint8)

    colour = np.dstack(
        [grey(old + 0.45 * young, top), grey(0.92 * old + 0.62 * young, top), grey(0.8 * old + young, top)]
    )
    panels = [
        colour,
        np.dstack([grey(young, top * 0.6)] * 3),
        np.dstack([grey(old, top)] * 3),
        np.dstack([grey(dust, np.percentile(dust[covered], 99))] * 3),
    ]
    panels[3][~covered & inside] = (80, 0, 0)
    sheet = Image.new("RGB", (N * 4, N))
    for i, (label, p) in enumerate(zip(("young+old", "young", "old", "dust"), panels)):
        sheet.paste(Image.fromarray(p), (i * N, 0))
        ImageDraw.Draw(sheet).text((i * N + 6, 6), f"{gid} {label}", fill=(255, 255, 0))
    sheet.save(f"{out}/flat.png")
    print(
        gid,
        "young share %.2f" % young_share,
        "centre moved",
        np.round([du, dv], 3),
        "young/dust r %.2f, best other orientation %.2f" % (scores[0], max(scores[1:])),
    )


def main(args):
    chosen = next((a.split("=")[1] for a in args if a.startswith("--source=")), None)
    seed_path, raw_dir, *ids = [a for a in args if not a.startswith("--")]
    with open(seed_path) as handle:
        seed = {e["id"]: e for e in json.load(handle)}
    for gid in ids:
        build(seed[gid], gid, raw_dir, chosen or DEFAULT_SOURCE[gid])


if __name__ == "__main__":
    main(sys.argv[1:])
