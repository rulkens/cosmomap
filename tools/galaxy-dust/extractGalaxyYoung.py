#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
extractGalaxyYoung.py: one galaxy's measured young light on a square disc-plane grid over -1..1
(the dust column's frame), as blue starlight and H-alpha, dust-corrected with its own column.
Writes <out>/<id>/derived/{young.f32 (blue, H-alpha), youngRest.f32, youngBody.f32, youngTrust.u8,
youngFrame.u8, young.json}; youngMaps.README.md says what they hold.
Usage: extractGalaxyYoung.py <seed.json> <rawDir> <outDir> <id> <grz.fits>
  [--hst <b.fits> <i.fits> <f658n.fits> | --square <bi.npz>]   (neither: blue from the g,r cutout)
"""

import argparse
import json
import os

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

import extractGalaxyDust as dust
import extractGalaxyLight as light_map
from splitGalaxyCentre import split_galaxy_centre
from splitYoung import YOUNG_RATIO, young_light

# Young grid cells a side per cell of the conservation grid, which matches the square light guide.
FINE, CELLS = 10, light_map.SQUARE
SIDE = FINE * CELLS
# V-band optical depth ratios of B, I and H-alpha (Cardelli law).
TAU_B, TAU_I, TAU_HA = 1.32, 0.60, 0.81
# Young light never takes more of a cell than this, as in the light guide.
YOUNG_MOST = 0.8
# The sharp source only places light: its scale to the light map is fitted over this, pc.
SCALE_PC = 150.0
# B/I (F435W/F814W) of a young population: PHANGS-CAT clusters run 3 (30 Myr) to 8 (newborn).
YOUNG_BI = 5.0
# Colour is read at the first of these Gaussian sigmas, pc, whose blue light reaches SNR_WANTED.
COLOUR_PC, SNR_WANTED = (40.0, 80.0, 160.0), 30.0
# Under this young share of the blue light, young light fades out.
SHARE_GATE = 0.15
# Effective width of HST F658N, angstrom, and the solar luminosity.
F658N_WIDTH, LSUN, MPC_CM = 78.0, 3.828e33, 3.0857e24


def disc_axes(side):
    axis = ((np.arange(side, dtype=np.float32) + 0.5) * 2 / side - 1).astype(np.float32)
    return np.meshgrid(axis, axis)


def polar_at(folder, name, x, y):
    """A log-polar derived map read at disc points, zero off its grid."""
    with open(os.path.join(folder, "column.json")) as handle:
        grid = json.load(handle)
    values = np.fromfile(os.path.join(folder, name), np.float32 if name.endswith("f32") else np.uint8)
    values = values.reshape(grid["rings"], grid["az"]).astype(np.float32)
    radius = np.maximum(np.hypot(x, y), grid["rMin"])
    ring = (1 - np.log(radius) / np.log(grid["rMin"])) * grid["rings"] - 0.5
    turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * grid["az"] - 0.5
    at = np.array([np.clip(ring, 0, grid["rings"] - 1), turn], np.float32)
    return np.where(radius < 1, ndimage.map_coordinates(values, at, order=1, mode="grid-wrap"), 0)


def sky_band(entry, data, wcs, x, y):
    """A sky image at disc points, and where it has data."""
    valid = np.isfinite(data) & (data != 0)
    column, row = wcs.world_to_pixel_values(*dust.disc_to_sky(entry, x, y))
    at = np.array([row, column], np.float32)
    values = ndimage.map_coordinates(np.where(valid, data, 0).astype(np.float32), at, order=1)
    seen = ndimage.map_coordinates(valid.astype(np.float32), at, order=1) > 0.99
    return values, seen


def hst_bands(entry, paths, x, y):
    """B, I and F658N as flux densities, sky taken off."""
    out = []
    for path in paths:
        with fits.open(path) as hdus:
            head = hdus[0].header
            data = hdus[0].data.astype(np.float32)
            # The Heritage mosaics say ELECTRONS but hold counts per second (D001OUUN) per 0.05"
            # pixel, and our cutout averaged those into larger ones.
            heritage = head["BUNIT"] == "ELECTRONS"
            if heritage:
                if head["D001OUUN"].strip() != "cps":
                    raise ValueError(f"{path}: electrons, not counts per second")
                pixels = (abs(np.linalg.det(WCS(head).celestial.pixel_scale_matrix)) ** 0.5 * 3600 / 0.05) ** 2
                data *= np.float32(head["PHOTFLAM"] * pixels)
            # Drizzled frames are already undistorted; their leftover SIP terms would shift them.
            plain = head.copy()
            for key in [k for k in plain if k.startswith(("A_", "B_", "AP_", "BP_"))]:
                del plain[key]
            wcs = WCS(plain).celestial
        # Sky: the low decile of the frame's seen pixels, which its corners reach.
        if heritage:
            data -= np.where(data != 0, np.percentile(data[data != 0][::7], 2), 0)
        values, seen = sky_band(entry, data, wcs, x, y)
        if not heritage:
            # Over-subtracted mosaics: their outskirts are the sky.
            outer = seen & (np.hypot(x, y) > 0.97)
            values -= np.median(values[outer])
        out.append((values, seen))
    return [values for values, _ in out], np.logical_and.reduce([seen for _, seen in out])


def star_mask(entry, folder, x, y):
    """Gaia's foreground stars on the young grid."""
    mask = np.zeros(x.shape, bool)
    per_arcsec = 1 / (entry["discRadiusPx"] * entry["pixelScaleArcsec"])
    cell = 2 / x.shape[0]
    squash = np.cos(dust.map_inclination(entry))
    name = next(f["name"] for f in entry["files"] if f["role"] == "stars")
    for ra, dec, gmag in dust.real_stars(os.path.join(folder, name)):
        u, v = dust.sky_to_disc(entry, ra, dec)
        if np.hypot(u, v) < 4 * per_arcsec or max(abs(u), abs(v)) >= 1:
            continue
        across = min(1.2 * 10 ** ((19 - gmag) / 7), 25.0) * per_arcsec
        along = across / squash
        x0, x1 = int((u - across + 1) / cell), int((u + across + 1) / cell) + 2
        y0, y1 = int((v - along + 1) / cell), int((v + along + 1) / cell) + 2
        part = (slice(max(y0, 0), y1), slice(max(x0, 0), x1))
        mask[part] |= ((x[part] - u) / across) ** 2 + ((y[part] - v) / along) ** 2 <= 1
    return mask


def red_peaks(blue, red, cover):
    """Sharp red sources: foreground stars Gaia has no motion for."""
    high = red - ndimage.median_filter(red, 9)
    noise = 1.4826 * np.median(np.abs(high[cover][::11])) + 1e-30
    peaks = (high == ndimage.maximum_filter(high, 7)) & (high > 60 * noise) & (high > 0.8 * (red - high))
    peaks &= (blue - ndimage.median_filter(blue, 9)) < 0.4 * high
    return ndimage.binary_dilation(peaks, iterations=4)


def old_ratio(blue, red, cover, radius, percentile):
    """blue/red of the old stars by radius: a low percentile of each annulus' coarse means."""
    block = max(1, blue.shape[0] // 120)
    b, r, ok = (ndimage.uniform_filter(np.where(cover, a, 0).astype(np.float32), block)[::block, ::block]
                for a in (blue, red, cover.astype(np.float32)))
    at = radius[::block, ::block]
    centres, values = [], []
    for low in np.arange(0.0, 0.98, 0.07):
        pick = (ok > 0.9) & (r > 0) & (at >= low) & (at < low + 0.07)
        if pick.sum() > 40:
            centres.append(low + 0.035)
            values.append(np.percentile(b[pick] / r[pick], percentile))
    values = ndimage.gaussian_filter1d(np.array(values), 1.0, mode="nearest")
    return np.interp(radius, centres, values).astype(np.float32)


def noise_of(a, cover):
    """Pixel noise from the faint half's scatter about a small median."""
    high = (a - ndimage.median_filter(a, 5))[::3, ::3]
    level = ndimage.uniform_filter(a, 25)[::3, ::3]
    seen = cover[::3, ::3]
    faint = seen & (level < np.median(level[seen]))
    return float(1.4826 * np.median(np.abs(high[faint])) + 1e-30)


def blurred(a, weight, sigma):
    """A Gaussian mean over the pixels `weight` keeps."""
    return ndimage.gaussian_filter(a * weight, sigma) / np.maximum(ndimage.gaussian_filter(weight, sigma), 1e-3)


def young_blue(blue, red, good, radius, cell_pc, young_ratio):
    """Young blue light: the sharp blue band over the old disc, with the colour that says how much
    is old read only where it is well measured. Returns it and the old red sources it dropped."""
    weight = good.astype(np.float32)
    noise_blue, noise_red = noise_of(blue, good), noise_of(red, good)
    old = old_ratio(blue, red, good, radius, 10)
    # Bright, compact and red: a globular or a foreground star. Fainter red peaks are the young
    # disc's own supergiants and AGB stars, and removing them flattens its grain.
    median_blue, median_red = ndimage.median_filter(blue, 9), ndimage.median_filter(red, 9)
    high_blue, high_red = blue - median_blue, red - median_red
    rejected = (high_red > 60 * noise_red) & (high_blue < 1.3 * old * high_red) & (radius > 0.05)
    rejected = ndimage.binary_dilation(rejected, iterations=2)
    # Feathered, so a removed source leaves no square patch.
    gone = np.minimum(2 * ndimage.gaussian_filter(rejected.astype(np.float32), 1.5), 1)
    blue = (blue + gone * (median_blue - blue)).astype(np.float32)
    red = (red + gone * (median_red - red)).astype(np.float32)

    colour_blue, colour_red, left = 0, 0, np.ones(blue.shape, np.float32)
    for i, sigma_pc in enumerate(COLOUR_PC):
        sigma = max(sigma_pc / cell_pc, 1.0)
        b, r = blurred(blue, weight, sigma), blurred(red, weight, sigma)
        snr = b / (noise_blue / (2 * np.sqrt(np.pi) * sigma))
        take = left if i == len(COLOUR_PC) - 1 else left * np.clip(snr / SNR_WANTED - 0.5, 0, 1)
        colour_blue, colour_red = colour_blue + take * b, colour_red + take * r
        left = left - take
    old_disc = old * colour_red
    share = np.clip((colour_blue - old_disc) / np.maximum(colour_blue * (1 - old / young_ratio), 1e-30), 0, 1)

    # The blue pixel itself, unsmoothed: at HST depth its star-to-star grain is signal, not noise.
    young = np.maximum(blue - old_disc, 0) * np.clip(share / SHARE_GATE, 0, 1)
    return np.where(good, young, 0).astype(np.float32), rejected


def light_of(entry, folder, grz, polar_column, av):
    """The light guide's own light and young light on its square cells, from the g,r cutout."""
    with fits.open(grz) as hdus:
        cube = hdus[0].data.astype(np.float32)[:2]
        wcs = WCS(hdus[0].header).celestial
    bad = light_map.artefacts(cube) | light_map.red_sources(cube)
    cube = [dust.fill(np.nan_to_num(band), ~bad) for band in cube]

    def sample(x, y):
        column, covered = polar_column(x, y)
        amount = np.where(np.hypot(x, y) < light_map.NUCLEUS_REACH,
                          np.minimum(column, light_map.NUCLEUS_MOST), column) * covered
        tau_v = amount * light_map.TAU_MEAN * av / light_map.AV_FITTED
        return [
            np.maximum(sky_band(entry, band, wcs, x, y)[0], 0)
            / (light_map.FRONT + (1 - light_map.FRONT) * np.exp(-tau * tau_v))
            for band, tau in zip(cube, light_map.BANDS)
        ]

    x, y = disc_axes(CELLS * 4)
    g, r = sample(x, y)
    radius = np.hypot(x, y)
    disc = (radius < 0.8) & (r > np.percentile(r, 30))
    old = np.percentile(g[disc] / r[disc], light_map.OLD_COLOUR)

    side = np.linspace(-1, 1, light_map.CENTRE)
    cx, cy = np.meshgrid(side, side)
    g_c, r_c = sample(cx, cy)
    light_c = (g_c + r_c) / 2
    old_c = light_c - young_light(np.maximum(g_c - old * r_c, 0), light_c, old)
    arcsec = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
    disc_kpc = np.radians(arcsec / 3600) * entry["distanceMpc"] * 1000
    _, _, taken = split_galaxy_centre(
        cx, cy, old_c, np.ones(cx.shape, bool), dust.map_inclination(entry),
        light_map.PSF_ARCSEC / arcsec, disc_kpc,
    )
    at = np.array([(y + 1) / 2 * (light_map.CENTRE - 1), (x + 1) / 2 * (light_map.CENTRE - 1)])
    whole = (g + r) / 2
    model = ndimage.map_coordinates(taken, at, order=1)
    # The bulge and bar model can ask for more than a pixel has (the dark ring around a bar): it
    # then takes what is there, so body + young + rest is the light and nothing is negative.
    total = np.maximum(whole - model, 0)
    over = float(np.maximum(model - whole, 0)[radius < 1].sum() / whole[radius < 1].sum())
    young = young_light(np.maximum(g - old * r, 0), whole, old)
    young = np.minimum(young, YOUNG_MOST * total)
    cells = lambda a: a.reshape(CELLS, 4, CELLS, 4).mean((1, 3))
    return cells(total), cells(young), cells(whole - total), over


def main():
    parser = argparse.ArgumentParser()
    for name in ("seed", "raw", "out", "id", "grz"):
        parser.add_argument(name)
    parser.add_argument("--av", type=float, help="the galaxy's A_V, when its light map already states one")
    parser.add_argument("--av-scale", type=float, default=1.0, help="for measuring what hangs on A_V")
    parser.add_argument("--hst", nargs="+", metavar="FITS", help="B, I and, when there is one, F658N")
    parser.add_argument("--square")
    args = parser.parse_args()
    with open(args.seed) as handle:
        entry = next(e for e in json.load(handle) if e["id"] == args.id)
    folder = os.path.join(args.raw, args.id)
    derived = os.path.join(folder, "derived")
    disc_pc = entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 206265 * entry["distanceMpc"] * 1e6
    cell_pc = 2 * disc_pc / SIDE

    probe_x, probe_y = disc_axes(512)
    probe = polar_at(derived, "column.f32", probe_x, probe_y)
    probe_cover = polar_at(derived, "coverage.u8", probe_x, probe_y) > 0.99
    unit = float(probe[probe_cover & (np.hypot(probe_x, probe_y) < 0.8)].mean())

    def polar_column(x, y):
        covered = polar_at(derived, "coverage.u8", x, y) > 0.99
        return polar_at(derived, "column.f32", x, y) / unit, covered

    # The amount of dust measured from how much redder the photo is where the column has dust.
    with fits.open(args.grz) as hdus:
        cube = hdus[0].data.astype(np.float32)[:2]
        wcs = WCS(hdus[0].header).celestial
    with open(os.path.join(derived, "column.json")) as handle:
        grid = json.load(handle)
    shape = (grid["rings"], grid["az"])
    column_polar = np.fromfile(os.path.join(derived, "column.f32"), np.float32).reshape(shape)
    covered_polar = np.fromfile(os.path.join(derived, "coverage.u8"), np.uint8).reshape(shape) > 0
    stars_work = dust.foreground_mask(dict(entry, method="optical"), folder, (2 * dust.WORK + 1,) * 2)
    av = args.av or light_map.dust_av(entry, grid, column_polar, covered_polar, list(cube), wcs, stars_work)
    av *= args.av_scale

    total, young_cells, body, over = light_of(entry, folder, args.grz, polar_column, av)

    x, y = disc_axes(SIDE)
    radius = np.hypot(x, y).astype(np.float32)
    column, covered = polar_column(x, y)
    column = np.where(radius < light_map.NUCLEUS_REACH,
                      np.minimum(column, light_map.NUCLEUS_MOST), column)
    tau_v = (column * covered * light_map.TAU_MEAN * av / light_map.AV_FITTED).astype(np.float32)
    del column
    seen_through = lambda tau: light_map.FRONT + (1 - light_map.FRONT) * np.exp(-tau * tau_v)

    line = None
    if args.hst:
        bands, cover = hst_bands(entry, args.hst, x, y)
        blue, red, line = (*bands, None)[:3]
        blue_tau, red_tau, blue_source = TAU_B, TAU_I, "HST B - I mosaics"
    elif args.square:
        data = np.load(args.square)
        half = data["b"].shape[0] // 2
        at = np.array([half + y * disc_pc / 8.0, half + x * disc_pc / 8.0], np.float32)
        blue, red = (ndimage.map_coordinates(data[k].astype(np.float32), at, order=1) for k in "bi")
        cover = ndimage.map_coordinates(data["seen"].astype(np.float32), at, order=1) > 0.99
        outer = cover & (radius > 0.97)
        blue, red = blue - np.median(blue[outer]), red - np.median(red[outer])
        blue_tau, red_tau, blue_source = TAU_B, TAU_I, "PHANGS-HST B - I, 8 pc"
    else:
        with fits.open(args.grz) as hdus:
            bands = hdus[0].data.astype(np.float32)
            wcs = WCS(hdus[0].header).celestial
        (blue, seen_b), (red, seen_r) = (sky_band(entry, bands[i], wcs, x, y) for i in (0, 1))
        cover = seen_b & seen_r
        blue_tau, red_tau, blue_source = *light_map.BANDS, "Legacy Surveys g - r, ground"
    cover &= radius < 1

    stars = star_mask(entry, folder, x, y)
    if args.hst or args.square:
        stars |= red_peaks(blue, red, cover) & (radius > 0.05)
    good = cover & ~stars
    blue = blue / seen_through(blue_tau).astype(np.float32)
    red = red / seen_through(red_tau).astype(np.float32)
    young_ratio = YOUNG_BI if args.hst or args.square else YOUNG_RATIO
    sharp, rejected = young_blue(blue, red, good, radius, cell_pc, young_ratio)
    if line is not None:
        continuum = old_ratio(line / seen_through(TAU_HA), red, good, radius, 35)
        line_flux = line / seen_through(TAU_HA).astype(np.float32) - continuum * red
        # Flux per source pixel to face-on Lsun/pc2.
        scale_pc = entry["distanceMpc"] * 1e6 / 206265 * 0.2
        watts = F658N_WIDTH * 4 * np.pi * (entry["distanceMpc"] * MPC_CM) ** 2 / LSUN
        ha = np.maximum(line_flux * watts / (scale_pc**2 / np.cos(dust.map_inclination(entry))), 0)
        ha_source, ha_pc = "HST ACS F658N - continuum ([N II] included)", 8.3
    elif os.path.exists(os.path.join(derived, "halpha.f32")):
        ha = polar_at(derived, "halpha.f32", x, y) / seen_through(TAU_HA)
        ha *= polar_at(derived, "halpha.coverage.u8", x, y) > 0.5
        with open(os.path.join(derived, "halpha.json")) as handle:
            ha_source, ha_pc = "PHANGS-MUSE H-alpha", json.load(handle)["resolutionPc"]
    ha = np.where(cover & ~stars, ha, 0).astype(np.float32)

    # Holes where stars were cut are filled from around them, then negatives (noise) dropped.
    def filled(a):
        weight = ndimage.gaussian_filter((~stars).astype(np.float32), 6)
        spread = ndimage.gaussian_filter(np.where(stars, 0, a), 6) / np.maximum(weight, 1e-3)
        return np.where(stars, spread, a).astype(np.float32)

    sharp = np.maximum(filled(sharp), 0)
    ha = filled(ha)

    # The sharp source places the light; the light map says how much.
    coarse = lambda a: a.reshape(CELLS, FINE, CELLS, FINE).mean((1, 3))
    upsampled = ndimage.zoom(young_cells, FINE, order=1, mode="nearest", grid_mode=True)
    sigma = SCALE_PC / cell_pc
    weight = ndimage.gaussian_filter(cover.astype(np.float32), sigma)
    scale = ndimage.gaussian_filter(upsampled * cover, sigma) / np.maximum(
        ndimage.gaussian_filter(sharp, sigma), 1e-3 * float(np.percentile(sharp, 99)))
    young = np.where(weight > 0.3, sharp * scale, 0).astype(np.float32)
    # A compact source may outshine its cell's colour estimate; the cell's light is the bound.
    mean = coarse(young)
    limit = np.minimum(1, YOUNG_MOST * total / np.maximum(mean, 1e-12)).astype(np.float32)
    # Interpolated, so no cell edge shows; taking each cell's lowest neighbour first keeps the bound.
    young *= ndimage.zoom(ndimage.minimum_filter(limit, 3), FINE, order=1, mode="nearest", grid_mode=True)
    rest = (total - coarse(young)).astype(np.float32)

    out = os.path.join(args.out, args.id, "derived")
    os.makedirs(out, exist_ok=True)
    np.stack([young, ha], -1).astype(np.float32).tofile(os.path.join(out, "young.f32"))
    rest.tofile(os.path.join(out, "youngRest.f32"))
    body.astype(np.float32).tofile(os.path.join(out, "youngBody.f32"))
    # Where the channels can be trusted: data there, dust known, no star or red source cut out.
    half = FINE // 2
    trust = (cover & covered & ~stars & ~rejected).reshape(CELLS * 2, half, CELLS * 2, half).mean((1, 3))
    np.round(255 * trust).astype(np.uint8).tofile(os.path.join(out, "youngTrust.u8"))
    # Where the sharp source has data at all, with or without a dust column.
    frame = cover.reshape(CELLS * 2, half, CELLS * 2, half).mean((1, 3))
    np.round(255 * frame).astype(np.uint8).tofile(os.path.join(out, "youngFrame.u8"))
    disc_cells = np.hypot(*disc_axes(CELLS)) < 1
    meta = {
        "side": SIDE,
        "restSide": CELLS,
        "discRadiusPc": round(float(disc_pc)),
        "cellPc": round(float(cell_pc), 1),
        "channels": ["blue young light, light-guide units", "H-alpha, face-on Lsun/pc2"],
        "blueSource": blue_source,
        "halphaSource": ha_source,
        "halphaResolutionPc": ha_pc,
        "dustAv": round(float(av), 3),
        "bodyShare": round(float(body[disc_cells].sum() / (total + body)[disc_cells].sum()), 3),
        "bodyModelOver": round(over, 4),
        "negativeCells": int(((rest < -1e-6 * total.max()) | (body < -1e-6 * total.max())).sum()),
        "youngShare": round(float(coarse(young)[disc_cells].sum() / total[disc_cells].sum()), 3),
        "conservation": round(float(((coarse(young) + rest)[disc_cells].sum()) / total[disc_cells].sum()), 5),
        "covered": round(float(cover[radius < 1].mean()), 3),
        "starsMasked": round(float(stars[radius < 1].mean()), 4),
    }
    with open(os.path.join(out, "young.json"), "w") as handle:
        json.dump(meta, handle, indent=2)
    print(args.id, json.dumps(meta))


if __name__ == "__main__":
    main()
