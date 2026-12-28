#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
extractGalaxyDust.py: galaxy images to GalaxyDustColumnMap, one folder per seed row under
<raw>/<id>/derived/ (column.f32, coverage.u8, flags.u8, column.json, preview.png), and the same
map before the log-polar resampling as square pixels (square.*; a `patch` row gets only these).

Disc plane: x right along the major axis, y down, never mirrored against the sky (north up,
east left). Radius 1 = the seed's discRadiusPx. Cells sit at azimuth (i + .5) / az turns of
atan2(y, x) and ring fraction (j + .5) / rings of ln(rMax / rMin), as dustColumnMapToScoreImage
reads them. Methods and their limits: docs/research/galaxy-dust-extraction.md.
Usage: uv run --script tools/galaxy-dust/extractGalaxyDust.py <seed.json> <rawDir> [id...]
"""
import json
import os
import sys

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from PIL import Image
from scipy import ndimage

import heating

AZ, RINGS, R_MIN, R_MAX = 1536, 512, 0.02, 1.0
WORK = 1200  # work-grid pixels per disc radius; a seed row's workPx overrides it
FWHM_ARCSEC = {"jwst-pah": 0.269}  # MIRI F770W
# Share of the starlight behind and in front of the dust sheet, as calibrated on M51's V band.
BACK, FRONT = 0.53, 0.47
TAU_MAX = 7.0
# Stellar share of the 8 um band per unit of 3.6 um (Helou+2004).
STARS_8_PER_36 = 0.232
# Median diameter. 300 pc matches NGC 628's JWST lanes better than 600 or 1200 pc;
# the price is that dust wider than about 200 pc is read as starlight and lost.
KERNEL_PC = 300
NEGATIVE, SATURATED, STAR_FILLED = 1, 2, 4  # bits of flags.u8
TRACERS = {
    "jwst-pah": ("PAH emission, JWST 7.7 um", "relative surface brightness"),
    "optical-attenuation": ("optical attenuation, g band, narrow structure", "optical depth, not recalibrated"),
    "emission-luminance": ("owner render, brightness", "relative contrast"),
    "arms-only": ("illustration, starlight of the arms", "relative contrast, NOT dust"),
    "optical-ellipse": ("optical attenuation against elliptical isophotes", "optical depth, not recalibrated"),
    "infrared-nonstellar": ("PAH emission, Spitzer 8 um less starlight", "relative surface brightness"),
    "far-infrared": ("cold dust emission, Herschel 500 um", "relative surface brightness"),
}


def smooth(image, weight, sigma):
    """Gaussian mean of the weighted pixels only, so masked stars leave no ring behind."""
    total = ndimage.gaussian_filter(image * weight, sigma)
    norm = ndimage.gaussian_filter(weight.astype(np.float32), sigma)
    return total / np.maximum(norm, 1e-6), norm


def fill(image, good):
    out = np.where(good, image, 0).astype(np.float32)
    done = good.copy()
    for sigma in (3, 10, 40):
        estimate, norm = smooth(out * done, done, sigma)
        take = ~done & (norm > 0.02)
        out[take] = estimate[take]
        done |= take
    return out


def grid():
    axis = (np.arange(2 * WORK + 1, dtype=np.float32) - WORK) / WORK
    return np.meshgrid(axis, axis)


def load_source(entry, folder):
    """The image in source pixels plus the map from disc-plane (x, y) to source (column, row)."""
    path = os.path.join(folder, entry["files"][0]["name"])
    scale = entry["discRadiusPx"]
    if "centrePx" in entry:
        cx, cy = entry["centrePx"]
        lum = np.asarray(Image.open(path).convert("L"), np.float32) / 255
        if entry["method"] == "arms-only":
            lum = lum**2.2
        return lum, np.ones(lum.shape, bool), lambda x, y: (cx + x * scale, cy + y * scale)
    image, valid, wcs = read_fits(path)
    if "skyPercentile" in entry:
        # Where no off field is free of the galaxy: its faintest pixels stand in for the sky.
        image = image - float(np.percentile(image[valid], entry["skyPercentile"]))
    if entry.get("skyFloor"):
        image = image - sky_floor(image, valid)
    for extra in entry["files"]:
        if extra["role"] == "sky":
            # A level-3 mosaic keeps the telescope's thermal and zodiacal background;
            # the programme's off-galaxy field of the same visit measures it.
            image = image - sky_level(os.path.join(folder, extra["name"]))

    def to_source(x, y):
        return wcs.world_to_pixel_values(*disc_to_sky(entry, x, y))

    if entry["method"] in ("infrared-nonstellar", "far-infrared"):
        image = image - background(entry, image, valid, wcs)
    return image, valid, to_source


def read_fits(path):
    with fits.open(path, memmap=False) as hdus:
        hdu = hdus["SCI"] if "SCI" in hdus else hdus[0]
        data = hdu.data.astype(np.float32)
        wcs = WCS(hdu.header).celestial
        # SINGS mosaics keep the camera's SIP terms, which a resampled mosaic no longer has.
        if not hdu.header["CTYPE1"].endswith("-SIP"):
            wcs.sip = None
    image = data if data.ndim == 2 else data[0]  # g of a grz cube
    valid = np.isfinite(image) & (image != 0)
    # Detector edges are unreliable; drop a rim.
    valid = ndimage.binary_erosion(valid, iterations=4)
    return np.nan_to_num(image), valid, wcs


def background(entry, image, valid, wcs):
    """Sky level: the median between 1.2 and 1.8 disc radii, or the faintest pixels of a mosaic
    that ends before that."""
    rows, columns = np.mgrid[0 : image.shape[0] : 8, 0 : image.shape[1] : 8]
    radius = np.hypot(*sky_to_disc(entry, *wcs.pixel_to_world_values(columns, rows)))
    here = valid[::8, ::8]
    ring = image[::8, ::8][here & (radius > 1.2) & (radius < 1.8)]
    return float(np.median(ring) if ring.size > 500 else np.percentile(image[::8, ::8][here], 2))


def map_inclination(entry):
    return 0.0 if entry.get("skyPlane") else np.radians(entry["inclinationDeg"])


def sky_level(path):
    with fits.open(path, memmap=False) as hdus:
        data = hdus["SCI"].data
    values = data[np.isfinite(data) & (data != 0)]
    return float(np.median(values))


def sky_floor(image, valid, cells=8):
    """The 3rd percentile of each of cells x cells blocks, interpolated: a background that steps
    between the tiles of a mosaic, with the diffuse floor of the disc lost along with it."""
    edges = [np.linspace(0, n, cells + 1).astype(int) for n in image.shape]
    floor = np.full((cells, cells), np.nan)
    for j in range(cells):
        for i in range(cells):
            block = (slice(edges[0][j], edges[0][j + 1]), slice(edges[1][i], edges[1][i + 1]))
            if valid[block].mean() > 0.2:
                floor[j, i] = np.percentile(image[block][valid[block]], 3)
    nearest = ndimage.distance_transform_edt(np.isnan(floor), return_distances=False, return_indices=True)
    zoom = [n / cells for n in image.shape]
    return ndimage.zoom(floor[tuple(nearest)], zoom, order=1, mode="nearest", grid_mode=True)


def disc_to_sky(entry, x, y):
    pa, inc = np.radians(entry["positionAngleDeg"]), map_inclination(entry)
    radius = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 3600
    major, minor = x * radius, -y * radius * np.cos(inc)
    east = major * np.sin(pa) + minor * np.cos(pa)
    north = major * np.cos(pa) - minor * np.sin(pa)
    dec = entry["decDeg"] + north
    return entry["raDeg"] + east / np.cos(np.radians(entry["decDeg"])), dec


def sky_to_disc(entry, ra, dec):
    pa, inc = np.radians(entry["positionAngleDeg"]), map_inclination(entry)
    radius = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 3600
    east = (ra - entry["raDeg"]) * np.cos(np.radians(entry["decDeg"]))
    north = dec - entry["decDeg"]
    major = east * np.sin(pa) + north * np.cos(pa)
    minor = east * np.cos(pa) - north * np.sin(pa)
    return major / radius, -minor / radius / np.cos(inc)


def deproject(entry, folder):
    image, valid, to_source = load_source(entry, folder)
    x, y = grid()
    column, row = to_source(x, y)
    coords = np.array([row, column], np.float32)
    step = entry["discRadiusPx"] / WORK
    if step > 1.2:
        image = smooth(image, valid, 0.4 * step)[0].astype(np.float32)
    weight = ndimage.map_coordinates(valid.astype(np.float32), coords, order=1, cval=0)
    return ndimage.map_coordinates(image, coords, order=1, cval=0), weight > 0.99


def real_stars(path):
    """(ra, dec, g) of a Gaia table's rows with a real parallax or proper motion."""
    with open(path) as handle:
        for line in handle:
            cells = line.rstrip("\n").split("\t")
            if len(cells) != 9:
                continue
            try:
                ra, dec, gmag, plx, e_plx, pmra, e_pmra, pmde, e_pmde = (
                    float(c) if c.strip() else 0.0 for c in cells
                )
            except ValueError:
                continue
            parallax = e_plx > 0 and plx / e_plx > 5
            if parallax or np.hypot(pmra / (e_pmra or np.inf), pmde / (e_pmde or np.inf)) > 5:
                yield ra, dec, gmag


def foreground_mask(entry, folder, shape):
    """Gaia stars with a real parallax or proper motion; galaxy clusters have neither."""
    mask = np.zeros(shape, bool)
    stars = [f for f in entry["files"] if f["role"] == "stars"]
    if not stars:
        return mask
    inc = map_inclination(entry)
    arcsec_per_unit = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    for ra, dec, gmag in real_stars(os.path.join(folder, stars[0]["name"])):
        u, v = sky_to_disc(entry, ra, dec)
        # Gaia gives some galaxy nuclei a spurious motion.
        nucleus = np.hypot(u, v) * arcsec_per_unit < 4
        if nucleus:
            continue
        sky = min(1.8 * 10 ** ((19 - gmag) / 7), 40.0)  # arcsec, grows with brightness
        if entry["method"] in ("jwst-pah", "infrared-nonstellar"):
            sky *= 0.5  # stars fade toward 8 um
        cx, cy = (u + 1) * WORK, (v + 1) * WORK
        rx = sky / arcsec_per_unit * WORK
        ry = rx / np.cos(inc)
        x0, x1 = int(max(cx - rx, 0)), int(min(cx + rx + 2, shape[1]))
        y0, y1 = int(max(cy - ry, 0)), int(min(cy + ry + 2, shape[0]))
        if x0 < x1 and y0 < y1:
            yy, xx = np.mgrid[y0:y1, x0:x1]
            mask[y0:y1, x0:x1] |= ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
    return mask


def noise_sigma(image, valid):
    """Robust pixel noise from differences 4 px apart in the faint outer disc."""
    x, y = grid()
    outer = valid & (np.hypot(x, y) > 0.8)
    both = outer[:, 4:] & outer[:, :-4]
    diff = (image[:, 4:] - image[:, :-4])[both]
    if diff.size < 1000:
        return 0.0
    return float(1.4826 * np.median(np.abs(diff - np.median(diff))) / np.sqrt(2))


def compact_sources(image, valid, sigma, excess):
    """Small round peaks well above their surroundings: stars and young clusters."""
    half = fill(image, valid)[::2, ::2]
    base = ndimage.zoom(ndimage.median_filter(half, 11), 2, order=1)[: image.shape[0], : image.shape[1]]
    hit = valid & (image - base > np.maximum(5 * sigma, excess * np.abs(base)))
    labels, count = ndimage.label(hit)
    keep = np.zeros(count + 1, bool)
    for index, box in enumerate(ndimage.find_objects(labels), 1):
        height, width = box[0].stop - box[0].start, box[1].stop - box[1].start
        area = int((labels[box] == index).sum())
        keep[index] = max(height, width) <= 18 and max(height, width) <= 2.5 * min(height, width) and area > 0.4 * height * width
    return ndimage.binary_dilation(keep[labels], iterations=3)


def radial_profile(image, good):
    x, y = grid()
    radius = np.hypot(x, y)
    bins = np.minimum((radius * 100).astype(int), 149)
    centres, values = [], []
    for index in range(150):
        pick = image[(bins == index) & good]
        if pick.size > 50:
            centres.append((index + 0.5) / 100)
            values.append(np.median(pick))
    values = ndimage.gaussian_filter1d(np.array(values), 1.0)
    return np.maximum(np.interp(radius, centres, values).astype(np.float32), 1e-6)


def shrink(value, sigma, k):
    """Positive part with what noise alone would reach taken out, so noise is not amplified."""
    value = np.maximum(value, 0)
    return value * np.maximum(0, 1 - (k * sigma / np.maximum(value, 1e-9)) ** 2)


def starlight(image, good, kernel):
    """I0: a circular median `kernel` work-px across, taken on the residual from the radial profile."""
    profile = radial_profile(image, good)
    ratio = fill(image, good) / profile
    radius = max(round(kernel / 8), 2)  # in pixels of the 4x smaller copy
    yy, xx = np.mgrid[-radius : radius + 1, -radius : radius + 1]
    small = ndimage.median_filter(ratio[::4, ::4], footprint=xx**2 + yy**2 <= radius**2)
    model = ndimage.zoom(small, 4, order=1)[: image.shape[0], : image.shape[1]]
    return np.maximum(model * profile, 1e-9)


def optical_depth(image, i0, sigma, good):
    """Dust sheet inside the starlight, I = I0 (f + b exp(-tau)); also the flags of unusable pixels."""
    behind = (image - FRONT * i0) / (BACK * i0)
    tau = -np.log(np.maximum(behind, np.exp(-TAU_MAX)))
    negative, saturated = tau < 0, behind <= np.exp(-TAU_MAX)
    sigma_tau = sigma / np.maximum(image - FRONT * i0, 2 * sigma + 1e-9)
    tau = shrink(tau, sigma_tau, 2.0)
    usable = good & ~saturated
    if usable.any():
        tau[saturated] = 1.01 * np.percentile(tau[usable], 99.9)
    return tau, negative * NEGATIVE + saturated * SATURATED


def optical_column(band, good, kernel, sigma):
    """tau of the g band against the median starlight around each pixel."""
    image = ndimage.gaussian_filter(fill(band, good), 1.2)
    i0 = starlight(image, good, kernel)
    tau, flags = optical_depth(image, i0, sigma, good)
    # Where the model itself sits in the noise there is nothing to divide.
    return tau * np.clip(i0 / (20 * sigma + 1e-9) - 0.5, 0, 1), flags


def isophote_light(image, good, squash):
    """I0 for a lenticular: the 75th percentile round each isophote of light axis ratio q, where
    `squash` = cos(inclination) / q takes disc-plane y to the isophote's frame. Dust only dims,
    and its flatter ellipse leaves part of every isophote clear."""
    x, y = grid()
    radius = np.hypot(x, y * squash)
    edges = np.concatenate([[0], np.geomspace(0.01, radius.max() + 1e-3, 120)])
    index = np.digitize(radius, edges) - 1
    centres, values = [], []
    picked = index[good]
    order = np.argsort(picked, kind="stable")
    levels = image[good][order]
    bounds = np.searchsorted(picked[order], np.arange(len(edges)))
    for ring in range(len(edges) - 1):
        cells = levels[bounds[ring] : bounds[ring + 1]]
        if cells.size > 20:
            centres.append((edges[ring] + edges[ring + 1]) / 2)
            values.append(np.percentile(cells, 75))
    return np.maximum(np.interp(radius, centres, values).astype(np.float32), 1e-9)


def ellipse_column(image, good, inclination, sigma):
    """tau against smooth elliptical isophotes; q is the one that leaves the smallest residual."""
    scores = {}
    for q in np.arange(0.5, 1.001, 0.05):
        squash = np.cos(inclination) / q
        model = isophote_light(image, good, squash)
        scores[float(q)] = (float(np.median(np.abs(image - model)[good] / model[good])), model)
    best = min(scores, key=lambda q: scores[q][0])
    tau, flags = optical_depth(image, scores[best][1], sigma, good)
    # The 75th percentile sits above clear sky by the isophote's own scatter: take out what the
    # outer, dust-free ring reads.
    outer = good & (np.hypot(*grid()) > 0.8)
    tau = np.maximum(tau - np.percentile(tau[outer], 75), 0)
    return tau, flags, best


def kernel_px(entry):
    """KERNEL_PC in work pixels; 0.02 of the disc where no distance is known."""
    if not entry["distanceMpc"]:
        return 0.02 * WORK
    disc_pc = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 206265 * entry["distanceMpc"] * 1e6
    return KERNEL_PC / disc_pc * WORK


def take_heating(entry, folder, image, covered):
    """`heating.gas_share` of `image` on the work grid; untouched where there is no H-alpha map."""
    found = heating.heated_light(entry, folder, *grid())
    if found is None:
        return image
    light, resolution_pc = found
    return heating.gas_share(image, covered, light, resolution_pc, heating.disc_pc(entry) / WORK)


def extract(entry, folder, halpha_folder=None):
    """`halpha_folder` holds derived/halpha.* where that is not the images' own folder."""
    image, covered = deproject(entry, folder)
    if entry["method"] == "infrared-nonstellar":
        star_file = next(f for f in entry["files"] if f["role"] == "starlight")
        light, seen = deproject({**entry, "files": [star_file]}, folder)
        image, covered = image - entry.get("starlightShare", STARS_8_PER_36) * light, covered & seen
    stars = foreground_mask(entry, folder, covered.shape)
    x, y = grid()
    for px, py, radius in entry.get("maskPx", []):
        (cx, cy), scale = entry["centrePx"], entry["discRadiusPx"]
        covered &= np.hypot(x - (px - cx) / scale, y - (py - cy) / scale) > radius / scale
    method = entry["method"]
    sigma = noise_sigma(image, covered)
    if method in ("jwst-pah", "infrared-nonstellar"):
        image = take_heating(entry, halpha_folder or folder, image, covered)
    excess = {"jwst-pah": 1.5, "optical-attenuation": 0.5, "optical-ellipse": 0.5}.get(method, 2.0)
    compact = compact_sources(image, covered & ~stars, sigma, excess)
    # A drawing has no stars; in the infrared maps a compact peak is dust round a young cluster.
    if method in ("arms-only", "infrared-nonstellar", "far-infrared"):
        compact[:] = False
    good = covered & ~stars & ~compact
    info = {}
    if method == "optical-attenuation":
        kernel = kernel_px(entry)
        column, flags = optical_column(image, good, kernel, sigma)
        sensitivity = {}
        for name, factor in (("half", 0.5), ("double", 2.0)):
            other = optical_column(image, good, kernel * factor, sigma)[0]
            sensitivity[name] = {
                "meanRatio": float(other[good].mean() / column[good].mean()),
                "correlation": float(np.corrcoef(other[good], column[good])[0, 1]),
            }
        info = {"kernelWorkPx": round(kernel), "kernelSensitivity": sensitivity, "meanRaw": float(column[good].mean())}
        if entry["distanceMpc"]:
            info["kernelPc"] = KERNEL_PC
    elif method == "optical-ellipse":
        # One source pixel: the small discs are upsampled several times onto the work grid.
        smoothed = ndimage.gaussian_filter(fill(image, good), max(1.2, 0.8 * WORK / entry["discRadiusPx"]))
        column, flags, q = ellipse_column(smoothed, good, np.radians(entry["inclinationDeg"]), sigma)
        info = {"lightAxisRatio": round(q, 2), "meanRaw": float(column[good].mean())}
    elif method == "arms-only":
        # Its dust is painted as broad soft bands and grain that no kernel separates from the arms.
        light = ndimage.gaussian_filter(fill(image, good), 0.015 * WORK)
        column = np.maximum(light / radial_profile(light, good) - 1, 0)
        flags = np.zeros(column.shape, np.uint8)
    else:
        # The Spitzer and Herschel images had their sky taken out on loading.
        sky = float(np.percentile(image[good], 20)) if method == "emission-luminance" else 0.0
        column = shrink(image - sky, sigma, 3.0)
        # Active nuclei and starburst rings outshine any column; keep them from setting the scale.
        # Over the disc alone: in a mosaic mostly of empty sky the whole field's percentile
        # clips a tenth of the galaxy to one value.
        cap = np.percentile(column[good & (np.hypot(*grid()) <= 1)], 99.9)
        flags = (column > cap) * np.uint8(SATURATED)
        column = np.minimum(column, cap)
    column = fill(column, good)
    flags = np.where(good, flags, STAR_FILLED).astype(np.uint8)
    if entry.get("skyPlane"):
        info["projection"] = "sky, not deprojected"
    if method in ("infrared-nonstellar", "far-infrared"):
        # MJy/sr before normalisation: what tells a dusty disc from a map of noise.
        info["meanRaw"] = float(column[good].mean())
    info["tracer"], info["quantity"] = TRACERS[method]
    # A hole as wide as a bright star's mask is missing data, not something to inpaint.
    holes = ndimage.binary_opening(stars, iterations=12)
    return column.astype(np.float32), covered & ~holes, flags, info


def to_polar(column, covered, flags, drop_zeros):
    column = ndimage.gaussian_filter(column, 0.8)
    total = np.zeros((RINGS, AZ), np.float32)
    weight = np.zeros((RINGS, AZ), np.float32)
    bits = np.zeros((RINGS, AZ), np.uint8)
    offsets = (np.arange(3) + 0.5) / 3
    for dj in offsets:
        radius = R_MIN * (R_MAX / R_MIN) ** ((np.arange(RINGS) + dj) / RINGS)
        for di in offsets:
            angle = 2 * np.pi * (np.arange(AZ) + di) / AZ
            coords = np.array(
                [(np.outer(radius, np.sin(angle)) + 1) * WORK, (np.outer(radius, np.cos(angle)) + 1) * WORK]
            )
            here = ndimage.map_coordinates(covered.astype(np.float32), coords, order=1) > 0.99
            total += ndimage.map_coordinates(column, coords, order=1) * here
            weight += here
            bits |= ndimage.map_coordinates(flags, coords, order=0)
    mask = weight >= 5
    polar = np.where(mask, total / np.maximum(weight, 1), 0)
    if drop_zeros:
        mask &= polar > 0
    area = (R_MIN * (R_MAX / R_MIN) ** ((np.arange(RINGS) + 0.5) / RINGS)) ** 2
    cell = area[:, None] * mask
    polar /= max(float((polar * cell).sum() / cell.sum()), 1e-12)
    share = float(cell.sum() / (area.sum() * AZ))
    return polar.astype(np.float32), mask.astype(np.uint8), bits, share


def save_square(entry, column, covered, flags, info, out):
    """The work grid itself, cropped to the coverage, mean 1 over the covered unfilled pixels."""
    rows, cols = np.flatnonzero(covered.any(1)), np.flatnonzero(covered.any(0))
    box = (slice(rows[0], rows[-1] + 1), slice(cols[0], cols[-1] + 1))
    column, covered, flags = column[box], covered[box], flags[box]
    mean = max(float(column[covered & (flags & STAR_FILLED == 0)].mean()), 1e-12)
    np.where(covered, column / mean, 0).astype(np.float32).tofile(os.path.join(out, "square.f32"))
    covered.astype(np.uint8).tofile(os.path.join(out, "square.coverage.u8"))
    flags.tofile(os.path.join(out, "square.flags.u8"))
    arcsec = entry["discRadiusPx"] * (entry["pixelScaleArcsec"] or 0) / WORK
    pc_per_arcsec = (entry["distanceMpc"] or 0) * 1e6 / 206265
    meta = {
        "width": column.shape[1],
        "height": column.shape[0],
        # Work pixel of the disc centre: cropped pixel (x, y) is work pixel (x + left, y + top).
        "left": int(cols[0]),
        "top": int(rows[0]),
        "centreWorkPx": WORK,
        "arcsecPerPx": arcsec or None,
        "pcPerPx": arcsec * pc_per_arcsec or None,
        "fwhmPc": FWHM_ARCSEC.get(entry["method"], 0) * pc_per_arcsec or None,
        "inclinationDeg": entry["inclinationDeg"],
        "meanBeforeNormalisation": mean,
        **{k: info[k] for k in ("tracer", "quantity")},
    }
    with open(os.path.join(out, "square.json"), "w") as handle:
        json.dump(meta, handle, indent=2)


def preview(polar, mask, size=1000):
    axis = (np.arange(size) - (size - 1) / 2) / (size / 2)
    x, y = np.meshgrid(axis, axis)
    radius = np.hypot(x, y)
    az = (np.arctan2(y, x) / (2 * np.pi)) % 1 * AZ - 0.5
    ring = np.log(np.maximum(radius, R_MIN) / R_MIN) / np.log(R_MAX / R_MIN) * RINGS - 0.5
    coords = np.array([np.clip(ring, 0, RINGS - 1), az % AZ])
    value = ndimage.map_coordinates(polar, coords, order=1, mode="grid-wrap")
    seen = ndimage.map_coordinates(mask.astype(np.float32), coords, order=0, mode="grid-wrap") > 0
    top = max(float(np.percentile(value[seen & (radius <= 1)], 99)), 1e-6)
    grey = (np.clip(value / top, 0, 1) ** 0.7 * 255).astype(np.uint8)
    rgb = np.stack([grey] * 3, -1)
    rgb[~seen & (radius <= 1)] = (40, 0, 60)  # inside the disc, no data
    rgb[radius > 1] = 0
    return Image.fromarray(rgb)


def main():
    global WORK
    seed_path, raw_dir, *wanted = sys.argv[1:]
    with open(seed_path) as handle:
        seed = json.load(handle)
    for entry in seed:
        folder = os.path.join(raw_dir, entry["id"])
        if wanted and entry["id"] not in wanted:
            continue
        if not all(os.path.exists(os.path.join(folder, f["name"])) for f in entry["files"]):
            print(f"{entry['id']}: files missing, run fetchGalaxyDust.ts")
            continue
        WORK = entry.get("workPx", 1200)
        column, covered, flags, info = extract(entry, folder)
        out = os.path.join(folder, "derived")
        os.makedirs(out, exist_ok=True)
        save_square(entry, column, covered, flags, info, out)
        if entry.get("patch"):
            # A field off the galaxy's centre has no disc to resample around.
            print(f"{entry['id']}: patch", flush=True)
            continue
        # A clipped optical depth is "not measured", not a gap in the dust.
        clipped = entry["method"] in ("optical-attenuation", "optical-ellipse")
        polar, mask, bits, share = to_polar(column, covered, flags, clipped)
        # A map that is not dust never goes by the dust column's name.
        stem = "arms" if entry["method"] == "arms-only" else "column"
        polar.tofile(os.path.join(out, stem + ".f32"))
        mask.tofile(os.path.join(out, "coverage.u8"))
        bits.tofile(os.path.join(out, "flags.u8"))
        with open(os.path.join(out, stem + ".json"), "w") as handle:
            json.dump({"az": AZ, "rings": RINGS, "rMin": R_MIN, "rMax": R_MAX, **info}, handle, indent=2)
        preview(polar, mask).save(os.path.join(out, "preview.png"))
        print(f"{entry['id']}: covered {share:.0%} of the disc", flush=True)


if __name__ == "__main__":
    main()
