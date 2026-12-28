#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
hiiLineColours.py: the colour of HII-region line light, from the line ratios of the measured
regions. Prints linear sRGB at unit luminance as the eye sees it (CIE 1931 2-degree) and the
shares of the light in DECam-like g, r, z bands, for low, median and high excitation.
Usage: uv run --script tools/galaxy-dust/hiiLineColours.py <catalogue.tsv>
"""

import sys

import numpy as np

from extractGalaxyHii import read_catalogue

# Vacuum-to-air differences do not matter at this precision. nm.
LINES = {"Hb": 486.1, "O3a": 495.9, "O3b": 500.7, "N2a": 654.8, "Ha": 656.3, "N2b": 658.4,
         "S2a": 671.6, "S2b": 673.1}
# Top-hat edges of DECam's g, r, z, nm: no line here reaches z.
BANDS = {"g": (400, 540), "r": (565, 715), "z": (850, 995)}
# Case B recombination at 1e4 K.
HA_OVER_HB = 2.86
XYZ_TO_SRGB = np.array(
    [[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]]
)


def cie_xyz(nm):
    """Wyman, Sloan & Shirley 2013, the multi-lobe fit of the CIE 1931 observer."""
    lobe = lambda mu, low, high: np.exp(-0.5 * ((nm - mu) / np.where(nm < mu, low, high)) ** 2)
    x = 1.056 * lobe(599.8, 37.9, 31.0) + 0.362 * lobe(442.0, 16.0, 26.7) - 0.065 * lobe(501.1, 20.4, 26.2)
    y = 0.821 * lobe(568.8, 46.9, 40.5) + 0.286 * lobe(530.9, 16.3, 31.1)
    z = 1.217 * lobe(437.0, 11.8, 36.0) + 0.681 * lobe(459.0, 26.0, 13.8)
    return np.array([x, y, z])


def fluxes(o3hb, n2ha, s2ha):
    """Line fluxes over H-beta, from [OIII]5007/Hb, [NII]6583/Ha and [SII]6716+6731/Ha."""
    ha = HA_OVER_HB
    return {
        "Hb": 1.0, "O3b": o3hb, "O3a": o3hb / 2.98, "Ha": ha,
        "N2b": n2ha * ha, "N2a": n2ha * ha / 2.94,
        "S2a": s2ha * ha * 0.58, "S2b": s2ha * ha * 0.42,
    }


def eye_rgb(line_fluxes):
    xyz = sum(flux * cie_xyz(np.float64(LINES[name])) for name, flux in line_fluxes.items())
    rgb = XYZ_TO_SRGB @ xyz
    # Outside sRGB: mix in the grey of the same luminance until no channel is negative.
    grey = xyz[1]
    if rgb.min() < 0:
        rgb = grey + (rgb - grey) * grey / (grey - rgb.min())
    return rgb / (np.array([0.2126, 0.7152, 0.0722]) @ rgb)


def band_shares(line_fluxes):
    total = sum(line_fluxes.values())
    return {
        band: sum(f for n, f in line_fluxes.items() if low <= LINES[n] < high) / total
        for band, (low, high) in BANDS.items()
    }


def main(path):
    table = read_catalogue(path)
    hb, o3, ha, n2 = (table[n] for n in ("FHb4861", "FOIII5006", "FHa6562", "FNII6583"))
    s2 = table["FSII6716"] + table["FSII6730"]
    with np.errstate(all="ignore"):
        ratios = np.array([o3 / hb, n2 / ha, s2 / ha])
        star_forming = (np.log10(ratios[1]) < -0.1) & (ha / hb > 2) & (hb > 0) & (o3 > 0)
    ratios, ha = ratios[:, star_forming], ha[star_forming]
    order = np.argsort(ratios[0])
    print(len(order), "regions")
    for label, (low, high) in (("low", (0, 0.33)), ("median", (0.33, 0.67)), ("high", (0.95, 1.0))):
        pick = order[int(low * len(order)) : int(high * len(order))]
        o3hb, n2ha, s2ha = np.median(ratios[:, pick], axis=1)
        f = fluxes(o3hb, n2ha, s2ha)
        print(
            f"{label:6s} [OIII]/Hb {o3hb:.2f} [NII]/Ha {n2ha:.2f} [SII]/Ha {s2ha:.2f}",
            "| eye linear sRGB", np.round(eye_rgb(f), 2).tolist(),
            "| g r z share", [round(float(v), 2) for v in band_shares(f).values()],
        )
    print("H-alpha alone, eye:", np.round(eye_rgb({"Ha": 1.0}), 2).tolist())


if __name__ == "__main__":
    main(sys.argv[1])
