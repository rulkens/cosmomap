#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
harvestGalaxyTraining.py: face-on galaxies to <raw>/<id>/training/ (square disc frame, radius 1 =
the seed's discRadiusPx). Originals land in <raw>/<id>/download/ until `purge`.
Usage: harvestGalaxyTraining.py <seed.json> <rawDir> <localRawDir> list|build|sheet|report|purge [id…]
"""

import concurrent.futures
import copy
import hashlib
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.request
import warnings

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS, FITSFixedWarning
from PIL import Image, ImageDraw
from scipy import ndimage

import extractGalaxyDust as dust
import extractGalaxyHii as hii

# Grid side; pixel i sits at disc (i - HALF) / HALF, as dust.grid() lays it out.
HALF = 512
SIDE = 2 * HALF + 1
# The zero of F770W: this percentile of the coarse in-disc map, whatever the product's own sky.
FLOOR_PERCENTILE, FLOOR_SCALE_PC = 2, 100
OPTICAL_FWHM_PC = 100
MAX_INCLINATION = 60
HELD_OUT = set(
    "ngc1300 ngc1566 ngc1433 ngc4303 ngc5068 ngc4459 ngc4214 ngc1808 ngc1809 ngc2090 ngc2903 ngc2997 "
    "ngc3621 ngc3627 ngc4424 ngc4536 ngc4569 ngc4826 ngc5236 ngc5643 ngc6300 ngc7456 ngc7496 ic1954".split()
)
DROPPED = {
    "ic5332": "F770W is noise-dominated",
    "ngc0300": "nearby, the field covers a small part of the galaxy",
    **{i: "over 60 deg inclination" for i in "ngc1559 ngc1792 ngc3137 ngc3521 ngc4731 ngc4951 ngc5530".split()},
}
# Patches of galaxies far wider than the field, not whole discs.
PATCHES = ("m33-", "m101-", "m81-", "m94-", "ngc4395-", "ngc4449-")
# In the MUSE release but left out of its folder listing.
UNLISTED_MUSE = "NGC7496_MAPS_copt_0.89asec.fits"
NO_OPTICAL = {
    "ic5273": "satellite trails cross the Legacy image",
    "ngc5042": "a bright trail crosses the Legacy image",
}
# Judged by eye on the contact sheets; unlisted galaxies are good.
QUALITY = {
    "ngc1068": ("usable", "active nucleus: diffraction spikes in the dust map"),
    "ngc1317": ("usable", "dust and young light only in the central ring"),
    "ngc1365": ("usable", "starburst nucleus dwarfs the disc; narrow dust field"),
    "ngc1808": ("usable", "starburst with outflow lanes"),
    "ngc1809": ("usable", "irregular, many foreground LMC stars masked"),
    "ngc2090": ("usable", "64 deg, large star masks"),
    "ngc2903": ("usable", "67 deg"),
    "ngc3344": ("usable", "large foreground-star masks"),
    "ngc3368": ("usable", "background step between F770W tiles"),
    "ngc3507": ("usable", "a bright star masks much of the inner disc"),
    "ngc3621": ("usable", "66 deg, many star masks"),
    "ngc4424": ("bad", "merger remnant, dust only in the centre"),
    "ngc4496a": ("usable", "overlapping companion at the north edge"),
    "ngc4536": ("usable", "66 deg"),
    "ngc4540": ("usable", "foreground star in the disc"),
    "ngc4569": ("usable", "70 deg, gas-stripped"),
    "ngc4654": ("usable", "background step between F770W tiles"),
    "ngc4781": ("usable", "59 deg; gap and trail in g, r"),
    "ngc4826": ("usable", "59 deg, little structure outside the centre"),
    "ngc5068": ("usable", "F770W covers half the frame"),
    "ngc5134": ("usable", "striped F770W background in one corner"),
    "ngc5236": ("usable", "frame holds only the inner part of M83"),
    "ngc7456": ("usable", "67 deg, faint and noisy"),
    "m51": ("usable", "companion at the edge, F770W covers half the frame"),
}
CATALOGUE = "https://archive.stsci.edu/hlsps/phangs-cat/dr5/hlsp_phangs-cat_hst_acs-uvis_dr5-targets_v1_machine-class{}-primary.fits"
CUTOUT = "https://www.legacysurvey.org/viewer/fits-cutout?ra={:.5f}&dec={:.5f}&layer={}&pixscale={:.3f}&size={}&bands=gr"
AGENT = {"User-Agent": "astro-cutout-client/1.0"}
CLUSTER_COLUMNS = ["x", "y", "ageMyr", "massMsun", "ebv", "class"]
PANEL = 300


def candidates(seed):
    out = []
    for e in seed:
        if e["method"] != "jwst-pah" or e["id"].startswith(PATCHES) or e["id"] in DROPPED:
            continue
        # Held-out galaxies are wanted whatever their tilt; the rest must be face-on.
        if e["inclinationDeg"] <= MAX_INCLINATION or held_out(e):
            out.append(e)
    return out


def held_out(entry):
    return bool(entry.get("heldOut")) or entry["id"] in HELD_OUT


def sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def sci_end(url):
    """Where a JWST mosaic's SCI extension ends (fitsSciEnd.ts): the variance planes behind it are unused."""
    head = hii.request(url, 0, 64 * 2880)
    primary = (re.search(rb"END {77}", head).start() // 2880 + 1) * 2880
    cut = primary + (re.search(rb"END {77}", head[primary:]).start() // 2880 + 1) * 2880
    header = fits.Header.fromstring(head[primary:cut])
    if "SCI" not in header["EXTNAME"]:
        raise OSError(f"no SCI extension at the start of {url}")
    size = abs(header["BITPIX"]) // 8 * header["NAXIS1"] * header["NAXIS2"]
    return cut + (size + 2879) // 2880 * 2880


def download(url, path, end=None):
    """To <path>, checked against the length the server declares; returns the manifest record."""
    headers = dict(AGENT, Range=f"bytes=0-{end - 1}") if end else AGENT
    if not os.path.exists(path):
        for attempt in range(5):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=300) as reply:
                    declared = reply.headers.get("Content-Length")
                    with open(path + ".part", "wb") as handle:
                        shutil.copyfileobj(reply, handle, 1 << 20)
                if declared and os.path.getsize(path + ".part") != int(declared):
                    raise OSError(f"short download of {url}")
                os.replace(path + ".part", path)
                break
            except (OSError, urllib.error.URLError) as error:
                if attempt == 4 or getattr(error, "code", 0) == 404:
                    raise
                time.sleep(90 if getattr(error, "code", 0) == 429 else 15)
    record = {"url": url, "bytes": os.path.getsize(path), "sha256": sha256(path)}
    return dict(record, range=f"0-{end - 1}") if end else record


def disc_pc(entry):
    return entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 206265 * entry["distanceMpc"] * 1e6


def axes():
    axis = (np.arange(SIDE, dtype=np.float32) - HALF) / HALF
    return np.meshgrid(axis, axis)


def dust_channel(entry, folder, f770w, gaia):
    """The seed pipeline's dust column with one background rule, resampled to the training grid."""
    entry = copy.deepcopy(entry)
    entry["files"] = [{"name": f770w, "role": "image"}, {"name": gaia, "role": "stars"}]
    for key in ("skyFloor", "skyPercentile"):
        entry.pop(key, None)
    plain_load, floor, noises = dust.load_source, {}, []
    plain_noise = dust.noise_sigma

    def recorded(image, valid):
        noises.append(plain_noise(image, valid))
        return noises[-1]

    def floored(entry, folder):
        image, valid, to_source = plain_load(entry, folder)
        coarse_sigma = FLOOR_SCALE_PC / 2.355 / (disc_pc(entry) / entry["discRadiusPx"])
        step = max(1, int(coarse_sigma / 2))
        coarse, weight = dust.smooth(image[::step, ::step], valid[::step, ::step], coarse_sigma / step)
        axis = np.linspace(-1, 1, 401)
        x, y = np.meshgrid(axis, axis)
        column, row = to_source(x, y)
        at = np.array([row, column]) / step
        inside = (ndimage.map_coordinates(weight, at, order=1) > 0.9) & (np.hypot(x, y) < 1)
        floor["value"] = float(np.percentile(ndimage.map_coordinates(coarse, at, order=1)[inside], FLOOR_PERCENTILE))
        return image - floor["value"], valid, to_source

    dust.load_source, dust.noise_sigma = floored, recorded
    dust.WORK = entry.get("workPx", 1200)
    try:
        column, covered, flags, _ = dust.extract(entry, folder)
    finally:
        dust.load_source, dust.noise_sigma = plain_load, plain_noise
    work, dust.WORK = dust.WORK, HALF
    x, y = axes()
    at = np.array([(y + 1) * work, (x + 1) * work])
    sigma = 0.4 * work / HALF
    value, _ = dust.smooth(column, covered, sigma)
    sample = lambda a: ndimage.map_coordinates(a.astype(np.float32), at, order=1)
    seen = sample(ndimage.uniform_filter(covered.astype(np.float32), 3)) > 0.9
    trust = seen & (sample(ndimage.uniform_filter((flags == 0).astype(np.float32), 3)) > 0.5) & (np.hypot(x, y) <= 1)
    squash = np.cos(dust.map_inclination(entry))
    value = np.where(seen, sample(value) * squash, np.nan)
    return value, trust, {"floorMJySr": floor["value"], "noiseMJySr": noises[-1] * squash}


def star_mask(entry, gaia):
    dust.WORK = HALF
    stars = dict(entry, method="optical", files=[{"name": gaia, "role": "stars"}])
    return dust.foreground_mask(stars, "", (SIDE, SIDE))


def optical_channels(entry, folder, stars):
    """g and r, face-on, at about 100 pc; None where Legacy has no image of the galaxy."""
    radius = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    scale = max(0.262, 2.04 * radius / 1000)
    size = int(np.ceil(2.04 * radius / scale))
    pc_px = disc_pc(entry) / HALF
    x, y = axes()
    for layer in ("ls-dr10", "ls-dr9"):
        path = os.path.join(folder, f"legacy-{layer}-gr.fits")
        try:
            record = download(CUTOUT.format(entry["raDeg"], entry["decDeg"], layer, scale, size), path)
        except urllib.error.HTTPError as error:
            # The service answers 500 where a layer has no brick at all.
            if error.code != 500:
                raise
            continue
        with fits.open(path, memmap=False) as hdus:
            cube = np.nan_to_num(hdus[0].data.astype(np.float32))
            wcs = WCS(hdus[0].header).celestial
        if cube.ndim == 3 and np.mean((cube != 0).all(0)) > 0.3:
            break
    else:
        return None
    bad = ndimage.binary_dilation((cube == 0).any(0), iterations=5)
    column, row = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    at = np.array([row, column], np.float32)
    sample = lambda a: ndimage.map_coordinates(a.astype(np.float32), at, order=1) > 0.3
    # Gaia alone: colour or compactness rejection takes dusty knots out of the arms.
    good = ~sample(bad) & ~stars
    sigma = OPTICAL_FWHM_PC / 2.355 / pc_px
    squash = np.cos(dust.map_inclination(entry))
    bands = []
    for band in cube:
        value = ndimage.map_coordinates(dust.fill(band, ~bad), at, order=1)
        smoothed, _ = dust.smooth(value, good, sigma)
        bands.append(np.where(good, smoothed * squash / scale**2, np.nan))
    inside = np.hypot(x, y) <= 1
    return bands, {"layer": layer, "record": record, "starShare": float(1 - good[inside].mean())}


def halpha_channel(entry, folder, stars, listing):
    name = re.search(rf"{entry['id'].upper()}_MAPS_copt_([0-9.]+)asec\.fits", listing)
    if not name:
        return None
    url = f"{hii.MAPS}/{name.group(0)}"
    path = os.path.join(folder, "muse-halpha.fits")
    if not os.path.exists(path):
        hii.fetch_extension(url, "HA6562_FLUX", path)
    with fits.open(path, memmap=False) as hdus:
        image, header = hdus[0].data.astype(np.float32), hdus[0].header
    # The mosaic's rim is ragged single spaxels.
    opened = ndimage.binary_opening(np.isfinite(image) & (image != 0), iterations=8)
    parts, _ = ndimage.label(opened)
    valid = ndimage.binary_erosion(parts == np.bincount(parts.ravel())[1:].argmax() + 1, iterations=3)
    x, y = axes()
    column, row = WCS(header).celestial.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    at = np.array([row, column], np.float32)
    step = 2 * entry["discRadiusPx"] * entry["pixelScaleArcsec"] / SIDE / hii.SPAXEL_ARCSEC
    sharp = dust.fill(np.where(valid, image, 0), valid)
    if step > 1.2:
        sharp = ndimage.gaussian_filter(sharp, 0.4 * step)
    seen = (ndimage.map_coordinates(valid.astype(np.float32), at, order=1) > 0.99) & ~stars
    spaxel = (hii.SPAXEL_ARCSEC / 206265) ** 2
    surface = 1e-20 * 4 * np.pi * (hii.MPC_CM / 1e6) ** 2 / spaxel / hii.LSUN
    value = ndimage.map_coordinates(sharp, at, order=1) * surface * np.cos(dust.map_inclination(entry))
    record = {"url": url, "extension": "HA6562_FLUX", "bytes": os.path.getsize(path), "sha256": sha256(path)}
    resolution = float(name.group(1)) / 206265 * entry["distanceMpc"] * 1e6
    return np.where(seen, value, np.nan), {"record": record, "resolutionPc": round(resolution)}


def read_catalogue(raw):
    """The machine-classified clusters (1, 2) and compact associations (3), all galaxies."""
    folder = os.path.join(raw, "_harvest", "catalog")
    os.makedirs(folder, exist_ok=True)
    rows, records = [], []
    for klass in ("1+2", "3"):
        url = CATALOGUE.format(klass)
        path = os.path.join(folder, os.path.basename(url))
        records.append(download(url, path))
        with fits.open(path, memmap=False) as hdus:
            table = hdus[1].data
            names = np.char.strip(table["PHANGS_GALAXY"].astype(str))
            values = np.stack(
                [table[k].astype(np.float64) for k in (
                    "PHANGS_RA", "PHANGS_DEC", "PHANGS_DR5_THILKER25_AGE", "PHANGS_DR5_THILKER25_MASS",
                    "PHANGS_DR5_THILKER25_EBV", "PHANGS_CLUSTER_CLASS_ML_VGG")], 1)
        rows.append((names, values))
    return np.concatenate([r[0] for r in rows]), np.concatenate([r[1] for r in rows]), records


def cluster_channel(entry, catalogue):
    names, values, records = catalogue
    # The catalogue drops leading zeros and splits a galaxy by pointing: ngc0628 is ngc628c and ngc628e.
    wanted = re.sub(r"^(ngc|ic)0+", r"\1", entry["id"]) + "[a-z]?"
    pick = np.array([re.fullmatch(wanted, n) is not None for n in names])
    if not pick.any():
        return None
    rows = values[pick].copy()
    u, v = dust.sky_to_disc(entry, rows[:, 0], rows[:, 1])
    rows[:, 0], rows[:, 1] = u, v
    # No footprint is published with the catalogue: the hull of its own objects, 250 pc wide.
    pc_px = disc_pc(entry) / HALF
    small = 4
    side = SIDE // small + 1
    mask = np.zeros((side, side), bool)
    at = np.round((np.stack([v, u], 1) + 1) * HALF / small).astype(int)
    at = at[((at >= 0) & (at < side)).all(1)]
    mask[at[:, 0], at[:, 1]] = True
    reach = 250 / (pc_px * small)
    apart = ndimage.distance_transform_edt(~mask)
    # Each object's surroundings, plus the gaps a wider closing bridges.
    closed = ndimage.distance_transform_edt(apart <= 3 * reach) > 2 * reach
    footprint = ndimage.binary_fill_holes((apart <= reach) | closed)
    footprint = np.repeat(np.repeat(footprint, small, 0), small, 1)[:SIDE, :SIDE]
    rows = rows[np.hypot(u, v) <= 1]
    return rows.astype(np.float32), footprint, {"records": records, "count": len(rows)}


def stretch(image, top=None):
    seen = np.isfinite(image)
    if top is None:
        top = np.percentile(image[seen], 99.3) if seen.any() else 1
    return np.arcsinh(8 * np.clip(np.nan_to_num(image) / max(top, 1e-9), 0, 1)) / np.arcsinh(8)


def panel(rgb, seen):
    """One square picture; purple where not observed, the disc edge dotted."""
    rgb = (np.clip(rgb, 0, 1) * 255).astype(np.uint8)
    rgb[~seen] = (45, 0, 65)
    image = Image.fromarray(rgb).resize((PANEL, PANEL), Image.LANCZOS)
    draw = ImageDraw.Draw(image)
    for turn in np.linspace(0, 2 * np.pi, 120, endpoint=False):
        draw.point(((np.cos(turn) + 1) * PANEL / 2, (np.sin(turn) + 1) * PANEL / 2), fill=(150, 150, 150))
    return image


def blank(text):
    image = Image.new("RGB", (PANEL, PANEL), (45, 0, 65))
    ImageDraw.Draw(image).text((PANEL // 2 - 40, PANEL // 2), text, fill=(200, 200, 200))
    return image


def picture(data, meta):
    x, y = axes()
    grey = lambda a: panel(np.stack([stretch(a)] * 3, -1), np.isfinite(a))
    none = blank("not observed")
    photo = blue = none
    if "g" in data:
        g, r = data["g"].astype(np.float32), data["r"].astype(np.float32)
        top = np.nanpercentile(r, 99.3)
        photo = panel(np.stack([stretch(r, top), stretch((g + r) / 2, top), stretch(g, top)], -1), np.isfinite(g))
        # For the eye only: g beyond what the reddest fifth of the disc would give at this r.
        inside = np.isfinite(g) & (np.hypot(x, y) < 1) & (r > np.nanpercentile(r, 30))
        excess = np.maximum(g - np.percentile(g[inside] / r[inside], 20) * r, 0)
        blue = panel(np.stack([stretch(excess) * k for k in (0.5, 0.75, 1.0)], -1), np.isfinite(g))
    ha = grey(data["halpha"].astype(np.float32)) if "halpha" in data else none
    clusters = none
    if "clusters" in data:
        clusters = panel(np.stack([data["clusterFootprint"] * 0.12] * 3, -1), np.ones((SIDE, SIDE), bool))
        draw = ImageDraw.Draw(clusters)
        for u, v, age, *_ in sorted(data["clusters"].tolist(), key=lambda c: -np.nan_to_num(c[2], nan=1e9)):
            colour = (90, 170, 255) if age <= 10 else (110, 220, 110) if age <= 100 else (220, 90, 70)
            px, py = (u + 1) * PANEL / 2, (v + 1) * PANEL / 2
            draw.rectangle((px, py, px + 1, py + 1), fill=colour if np.isfinite(age) else (120, 120, 120))
    row = Image.new("RGB", (PANEL * 5 + 16, PANEL + 18), (0, 0, 0))
    for i, image in enumerate((photo, grey(data["dust"].astype(np.float32)), blue, ha, clusters)):
        row.paste(image, (i * (PANEL + 4), 18))
    label = (f"{meta['id']}  i={meta['inclinationDeg']:.0f}  {meta['pcPerPx']:.1f} pc/px"
             f"{'  HELD OUT' if meta['heldOut'] else ''}  dust cov {meta['observed']['dust']:.2f}"
             f"  floor {meta['dust']['floorMJySr']:.2f}  clusters {meta['clusterCount']}")
    ImageDraw.Draw(row).text((4, 3), label, fill=(255, 255, 255))
    return row


def build(entry, raw, local, catalogue, listing):
    galaxy = entry["id"]
    folder = os.path.join(raw, galaxy, "download")
    out = os.path.join(raw, galaxy, "training")
    os.makedirs(folder, exist_ok=True)
    os.makedirs(out, exist_ok=True)
    sources = {}
    paths = {}
    for file in entry["files"]:
        if file["role"] not in ("image", "stars"):
            continue
        here = os.path.join(local, galaxy, file["name"])
        if os.path.exists(here):
            record = {"url": file["url"], "bytes": os.path.getsize(here), "sha256": sha256(here)}
        else:
            here = os.path.join(folder, file["name"])
            record = download(file["url"], here, file.get("sciOnly") and sci_end(file["url"]))
        pinned = os.path.join(local, galaxy, file["name"] + ".sha256")
        if os.path.exists(pinned):
            with open(pinned) as handle:
                if handle.read().split()[0] != record["sha256"]:
                    raise OSError(f"{galaxy}/{file['name']}: sha256 differs from the pinned one")
        paths[file["role"]] = os.path.abspath(here)
        sources[file["name"]] = record

    stars = star_mask(entry, paths["stars"])
    value, trust, dust_meta = dust_channel(entry, "", paths["image"], paths["stars"])
    data = {"dust": value.astype(np.float16), "dustTrust": trust}
    x, y = axes()
    inside = np.hypot(x, y) <= 1
    meta = {
        "id": galaxy,
        "heldOut": held_out(entry),
        "inclinationDeg": entry["inclinationDeg"],
        "side": SIDE,
        "discRadiusPc": round(disc_pc(entry)),
        "pcPerPx": round(disc_pc(entry) / HALF, 2),
        "dust": dict(dust_meta, fwhmPc=round(0.269 / 206265 * entry["distanceMpc"] * 1e6)),
    }
    observed = {"dust": float(np.isfinite(value)[inside].mean())}
    meta["dust"]["trusted"] = round(float(trust[inside].mean()), 3)
    meta["dust"]["medianOverNoise"] = round(
        float(np.nanmedian(value[np.hypot(x, y) < 0.8]) / max(dust_meta["noiseMJySr"], 1e-9)), 1)

    optical = None if galaxy in NO_OPTICAL else optical_channels(entry, folder, stars)
    if optical:
        (g, r), info = optical
        data["g"], data["r"] = g.astype(np.float16), r.astype(np.float16)
        observed["blueRed"] = float(np.isfinite(g)[inside].mean())
        sources["legacy"] = info.pop("record")
        meta["blueRed"] = info
    line = halpha_channel(entry, folder, stars, listing)
    if line:
        value, info = line
        data["halpha"] = value.astype(np.float16)
        observed["halpha"] = float(np.isfinite(value)[inside].mean())
        sources["halpha"] = info.pop("record")
        meta["halpha"] = info
    found = cluster_channel(entry, catalogue)
    meta["clusterCount"] = 0
    if found:
        rows, footprint, info = found
        data["clusters"], data["clusterFootprint"] = rows, footprint
        observed["clusters"] = float(footprint[inside].mean())
        meta["clusterCount"] = info["count"]
        meta["clusterColumns"] = CLUSTER_COLUMNS
        sources["phangsCat"] = info["records"]
    meta["observed"] = {k: round(v, 3) for k, v in observed.items()}
    meta["sources"] = sources
    np.savez_compressed(os.path.join(out, "channels.npz"), **data)
    with open(os.path.join(out, "meta.json"), "w") as handle:
        json.dump(meta, handle, indent=2)
    picture(data, meta).save(os.path.join(out, "panel.png"))
    print(galaxy, json.dumps(meta["observed"]), "floor", round(dust_meta["floorMJySr"], 3),
          "snr", meta["dust"]["medianOverNoise"], "clusters", meta["clusterCount"], flush=True)


def build_one(job):
    warnings.simplefilter("ignore", FITSFixedWarning)
    try:
        if shutil.disk_usage(job[1]).free < 20e9:
            raise OSError("under 20 GB free")
        build(*job)
    except Exception as error:  # one bad galaxy must not stop the batch
        print(f"{job[0]['id']}: FAILED {type(error).__name__}: {error}", flush=True)


def sheet(raw, ids, path):
    rows = [Image.open(os.path.join(raw, i, "training", "panel.png")) for i in ids]
    out = Image.new("RGB", (rows[0].width, 18 + sum(r.height + 4 for r in rows)))
    draw = ImageDraw.Draw(out)
    for i, title in enumerate(("photo (g, r)", "dust F770W", "blue excess (view only)", "H-alpha", "clusters: blue <10 Myr, green <100")):
        draw.text((i * (PANEL + 4) + 4, 3), title, fill=(255, 255, 0))
    top = 18
    for row in rows:
        out.paste(row, (0, top))
        top += row.height + 4
    out.save(path)


def report(raw, ids):
    """training-manifest.json and training-table.md over every extracted galaxy."""
    manifest, lines = {}, ["| galaxy | pc per pixel | channels observed | held out | quality |", "|---|---|---|---|---|"]
    for galaxy in ids:
        path = os.path.join(raw, galaxy, "training", "meta.json")
        if not os.path.exists(path):
            continue
        with open(path) as handle:
            meta = json.load(handle)
        grade, why = QUALITY.get(galaxy, ("good", ""))
        manifest[galaxy] = {"heldOut": meta["heldOut"], "quality": grade, "why": why, "sources": meta["sources"]}
        channels = ", ".join(f"{k} {v:.0%}" for k, v in meta["observed"].items())
        lines.append(f"| {galaxy} | {meta['pcPerPx']} | {channels} | {'yes' if meta['heldOut'] else ''} |"
                     f" {grade}{': ' + why if why else ''} |")
    for galaxy, why in DROPPED.items():
        manifest[galaxy] = {"quality": "dropped", "why": why}
    with open(os.path.join(raw, "training-manifest.json"), "w") as handle:
        json.dump(manifest, handle, indent=1)
    with open(os.path.join(raw, "training-table.md"), "w") as handle:
        handle.write("\n".join(lines) + "\n")


def main():
    seed_path, raw, local, command, *ids = sys.argv[1:]
    with open(seed_path) as handle:
        seed = json.load(handle)
    by_id = {e["id"]: e for e in candidates(seed)}
    if command == "list":
        print(len(by_id), " ".join(by_id))
    elif command == "purge":
        for galaxy in ids:
            if not os.path.exists(os.path.join(raw, galaxy, "training", "channels.npz")):
                raise SystemExit(f"{galaxy}: not extracted, keeping its originals")
            shutil.rmtree(os.path.join(raw, galaxy, "download"), ignore_errors=True)
    elif command == "report":
        report(raw, by_id)
    elif command == "sheet":
        out, *wanted = ids
        sheet(raw, wanted, out)
    else:
        catalogue = read_catalogue(raw)
        listing = hii.request(hii.LISTING).decode() + " " + UNLISTED_MUSE
        jobs = [(by_id[i], raw, local, catalogue, listing) for i in ids]
        with concurrent.futures.ProcessPoolExecutor(max_workers=2) as pool:
            list(pool.map(build_one, jobs))


if __name__ == "__main__":
    main()
