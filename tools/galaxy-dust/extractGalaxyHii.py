#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
extractGalaxyHii.py: PHANGS-MUSE to one galaxy's measured H-alpha map and HII region list, in the
disc frame of its dust column map (MUSE DR1 maps and Groves+2023 nebulae, both CC BY 4.0).
Writes <outDir>/<id>/derived/{halpha.f32, halpha.coverage.u8, halpha.json, hii.json}.
Usage: uv run --script tools/galaxy-dust/extractGalaxyHii.py <seed.json> <outDir> <catalogue.tsv> <id>…
The catalogue is VizieR J/MNRAS/520/4902/catalog as tab-separated values.
"""

import json
import os
import re
import sys
import urllib.request

import numpy as np
from astropy.io import fits
from astropy.wcs import WCS
from scipy import ndimage

import extractGalaxyDust as dust

RELEASE = "https://ws-cadc.canfar.net/vault/files/phangs/RELEASES"
MAPS = RELEASE + "/PHANGS-MUSE/DR1.0/MAPS"
MASKS = RELEASE + "/Groves_etal_2023/spatial_masks"
LISTING = "https://www.canfar.net/storage/vault/list/phangs/RELEASES/PHANGS-MUSE/DR1.0/MAPS"
AGENT = {"User-Agent": "astro-cutout-client/1.0"}
SPAXEL_ARCSEC = 0.2
LSUN = 3.828e33
MPC_CM = 3.0857e24
# H-alpha and H-beta attenuation per E(B-V), O'Donnell 1994 at R_V 3.1.
K_HA, K_HB = 2.52, 3.66


def request(url, start=None, end=None):
    headers = dict(AGENT)
    if start is not None:
        headers["Range"] = f"bytes={start}-{end - 1}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=600) as reply:
        return reply.read()


def fetch_extension(url, name, path):
    """One image extension of a remote FITS file, by range requests: the whole file is ~500 MB."""
    offset = 0
    while True:
        text = b""
        while not re.search(rb"END {77}", text):
            text += request(url, offset + len(text), offset + len(text) + 2880 * 4)
        cut = (re.search(rb"END {77}", text).start() // 2880 + 1) * 2880
        header = fits.Header.fromstring(text[:cut])
        axes = [header[f"NAXIS{i + 1}"] for i in range(header["NAXIS"])]
        size = int(np.prod(axes)) * abs(header["BITPIX"]) // 8 if axes else 0
        if header.get("EXTNAME", "").strip() == name:
            data = request(url, offset + cut, offset + cut + size)
            array = np.frombuffer(data, f">f{abs(header['BITPIX']) // 8}").reshape(axes[::-1])
            fits.writeto(path, array.astype(np.float32), header, overwrite=True)
            return
        offset += cut + (size + 2879) // 2880 * 2880


def disc_cells():
    """Disc-plane x, y of every cell of the column map's grid."""
    radius = dust.R_MIN * (dust.R_MAX / dust.R_MIN) ** ((np.arange(dust.RINGS) + 0.5) / dust.RINGS)
    angle = (np.arange(dust.AZ) + 0.5) * 2 * np.pi / dust.AZ
    return radius, np.outer(radius, np.cos(angle)), np.outer(radius, np.sin(angle))


def read_catalogue(path, galaxy=None):
    """The catalogue's numeric columns, of one galaxy or of all."""
    with open(path) as handle:
        lines = [line.rstrip("\n").split("\t") for line in handle if line.strip() and line[0] != "#"]
    names = [name.strip() for name in lines[0]]
    at = names.index("Galaxy")
    rows = [row for row in lines[3:] if galaxy in (None, row[at].strip())]
    number = lambda text: float(text) if text.strip() else np.nan
    return {
        name: np.array([number(row[i]) for row in rows])
        for i, name in enumerate(names)
        if name != "Galaxy"
    }


def hii_only(table):
    """Nebulae inside the star-forming side of both diagnostic lines, clear of stars and edges."""
    with np.errstate(all="ignore"):
        o3 = np.log10(table["FOIII5006"] / table["FHb4861"])
        n2 = np.log10(table["FNII6583"] / table["FHa6562"])
        s2 = np.log10((table["FSII6716"] + table["FSII6730"]) / table["FHa6562"])
        kauffmann = (n2 < 0.05) & (o3 < 0.61 / (n2 - 0.05) + 1.3)
        kewley = (s2 < 0.32) & (o3 < 0.72 / (s2 - 0.32) + 1.3)
    # Without [OIII] or H-beta there is no diagram: the [NII] ratio alone decides.
    diagram = np.where(np.isfinite(o3), kauffmann & kewley, n2 < -0.1)
    return diagram & (table["FlagStar"] == 0) & (table["FlagEdge"] == 0) & (table["FHa6562"] > 0)


def region_list(entry, table):
    keep = hii_only(table)
    table = {name: column[keep] for name, column in table.items()}
    distance = entry["distanceMpc"]
    x, z = dust.sky_to_disc(entry, table["RAJ2000"], table["DEJ2000"])
    with np.errstate(all="ignore"):
        decrement = table["FHa6562"] / table["FHb4861"] / 2.86
        ebv = np.clip(np.nan_to_num(2.5 / (K_HB - K_HA) * np.log10(decrement)), 0, 1.5)
        flux = np.where(
            np.isfinite(table["FHa6562cor"]),
            table["FHa6562cor"],
            table["FHa6562"] * 10 ** (0.4 * K_HA * ebv),
        )
        o3 = np.log10(table["FOIII5006"] / table["FHb4861"])
    luminosity = np.log10(flux * 1e-20 * 4 * np.pi * (distance * MPC_CM) ** 2)
    size = np.sqrt(table["Area"] / np.pi) * SPAXEL_ARCSEC / 206265 * distance * 1e6
    inside = (np.hypot(x, z) <= 1) & np.isfinite(luminosity)
    order = [i for i in np.argsort(-luminosity) if inside[i]]
    return [
        [
            round(float(x[i]), 4),
            round(float(z[i]), 4),
            round(float(luminosity[i]), 2),
            int(round(float(size[i]))),
            round(float(np.clip(np.nan_to_num(o3[i], nan=-0.5), -1.5, 1.0)), 2),
            round(float(3.1 * ebv[i]), 2),
        ]
        for i in order
    ]


def main(seed_path, out_dir, catalogue, galaxies):
    with open(seed_path) as handle:
        seed = {e["id"]: e for e in json.load(handle)}
    listing = request(LISTING).decode()
    for galaxy in galaxies:
        entry = seed[galaxy]
        if entry.get("heldOut"):
            sys.exit(f"{galaxy}: held out")
        upper = galaxy.upper()
        folder = os.path.join(out_dir, galaxy)
        derived = os.path.join(folder, "derived")
        os.makedirs(derived, exist_ok=True)

        name = re.search(rf"{upper}_MAPS_copt_([0-9.]+)asec\.fits", listing)
        map_path = os.path.join(folder, "muse-halpha.fits")
        if not os.path.exists(map_path):
            fetch_extension(f"{MAPS}/{name.group(0)}", "HA6562_FLUX", map_path)
        mask_path = os.path.join(folder, "muse-nebulae-mask.fits")
        if not os.path.exists(mask_path):
            with open(mask_path, "wb") as handle:
                handle.write(request(f"{MASKS}/{upper}_nebulae_mask_V2.fits"))

        with fits.open(map_path) as hdus:
            image, header = hdus[0].data.astype(np.float32), hdus[0].header
        with fits.open(mask_path) as hdus:
            mask = next(h.data for h in hdus if h.data is not None and h.data.ndim == 2)
        valid = np.isfinite(image) & (image != 0)
        # Unmasked spaxels are -1 or NaN; region ids count from 0.
        nebula = np.nan_to_num(mask.astype(np.float32), nan=-1) >= 0
        total = float(image[valid].sum())
        dig = 1 - float(image[valid & nebula].sum()) / total

        radius, x, y = disc_cells()
        ra, dec = dust.disc_to_sky(entry, x, y)
        column, row = WCS(header).celestial.world_to_pixel_values(ra, dec)
        coords = np.array([row, column], np.float32)
        # A cell far wider than a spaxel would alias: smooth to half the cell first.
        arcsec = entry["discRadiusPx"] * entry["pixelScaleArcsec"]
        cell = arcsec * np.log(dust.R_MAX / dust.R_MIN) / dust.RINGS / SPAXEL_ARCSEC
        sharp = dust.fill(np.where(valid, image, 0), valid)
        soft = ndimage.gaussian_filter(sharp, 0.5 * cell) if cell > 1.5 else sharp
        outer = np.clip(np.log(radius / radius[0]) / np.log(1 / radius[0]), 0, 1)[:, None]
        sampled = ndimage.map_coordinates(sharp, coords, order=1)
        if cell > 1.5:
            sampled += outer * (ndimage.map_coordinates(soft, coords, order=1) - sampled)
        covered = ndimage.map_coordinates(valid.astype(np.float32), coords, order=1) > 0.99

        # 1e-20 erg/s/cm2 a spaxel on the sky to Lsun/pc2 of the disc; distance cancels.
        spaxel_steradian = (SPAXEL_ARCSEC / 206265) ** 2
        parsec_cm = MPC_CM / 1e6
        cos_i = np.cos(dust.map_inclination(entry))
        to_surface = 1e-20 * 4 * np.pi * parsec_cm**2 / spaxel_steradian / LSUN * cos_i
        (sampled * to_surface * covered).astype(np.float32).tofile(os.path.join(derived, "halpha.f32"))
        covered.astype(np.uint8).tofile(os.path.join(derived, "halpha.coverage.u8"))

        regions = region_list(entry, read_catalogue(catalogue, upper))
        disc_pc = arcsec / 206265 * entry["distanceMpc"] * 1e6
        rings = covered.mean(1)
        half = radius[np.nonzero(rings > 0.5)[0]]
        credit = "PHANGS-MUSE (Emsellem+2022, Groves+2023)"
        common = {
            "discRadiusPc": round(float(disc_pc)),
            "digFraction": round(dig, 3),
            # Radius within which at least half of each ring was observed.
            "coverageRadius": round(float(half.max()), 3) if len(half) else 0,
            "licence": "CC BY 4.0",
            "credit": credit,
        }
        with open(os.path.join(derived, "halpha.json"), "w") as handle:
            json.dump(
                {
                    "rings": dust.RINGS,
                    "az": dust.AZ,
                    "rMin": dust.R_MIN,
                    "rMax": dust.R_MAX,
                    "units": "Lsun/pc2, face-on, observed",
                    "source": "phangs-muse-dr1",
                    "resolutionPc": round(
                        float(name.group(1)) / 206265 * entry["distanceMpc"] * 1e6
                    ),
                    **common,
                },
                handle,
                indent=2,
            )
        with open(os.path.join(derived, "hii.json"), "w") as handle:
            json.dump(
                {
                    "source": "phangs-muse-groves2023",
                    **common,
                    "columns": ["x", "z", "logLHa", "radiusPc", "logO3Hb", "aV"],
                    "regions": regions,
                },
                handle,
                separators=(",", ":"),
            )
        size = os.path.getsize(os.path.join(derived, "hii.json")) / 1024
        print(
            f"{galaxy}: {len(regions)} HII regions, {size:.0f} KB, diffuse {dig:.2f}, "
            f"coverage radius {common['coverageRadius']}",
            flush=True,
        )


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:])
