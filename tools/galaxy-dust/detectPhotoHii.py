#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""
detectPhotoHii.py: HII regions of a colour photo that carries H-alpha, as compact light redder
than green and not yellow, which neither young stars (blue) nor dust (a deficit) make.
Writes a hii.json of the same columns as extractGalaxyHii.py's, lengths in the disc's radius.
Usage: uv run --script tools/galaxy-dust/detectPhotoHii.py <job.json> <out.json>
<job.json>: photo, centerPx, radiusPx, paDeg, axisRatio, radiusKpc.
"""

import json
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

# Background window over the disc's radius: wide beside an HII complex, narrow beside an arm.
WINDOW = 0.04
# A source's red excess over green: in noise units, and as a share of its red excess.
PEAK_SNR, PINK = 3.0, 0.2
# Blue excess over green as a share of red: below it the source is a yellow or orange star.
MAGENTA = -0.1
# A photo with H-alpha has this share of its bright compact sources pink. Not reliable: of eight
# calibration photos it also accepts two without H-alpha (M100, NGC 1365 in B, V, R).
PINK_SHARE_WITH_HA = 0.08
# Candidates out to this many disc radii.
REACH = 1.1


def linear(path):
    srgb = np.asarray(Image.open(path).convert("RGB"), np.float32) / 255
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def disc_plane(job, column, row):
    """Photo pixels to the disc plane, x along the major axis, z as image y down."""
    angle = np.radians(job["paDeg"])
    dx, dy = column - job["centerPx"][0], row - job["centerPx"][1]
    x = dx * np.cos(angle) + dy * np.sin(angle)
    z = -dx * np.sin(angle) + dy * np.cos(angle)
    return x / job["radiusPx"], z / job["radiusPx"] / job["axisRatio"]


def excess(job, rgb):
    """Compact light over its neighbourhood, per channel, and the noise of red minus green."""
    window = max(9, int(round(WINDOW * job["radiusPx"]))) | 1
    soft = ndimage.gaussian_filter(rgb, (0.8, 0.8, 0))
    out = soft - ndimage.median_filter(soft, (window, window, 1))
    pink = out[..., 0] - out[..., 1]
    # Local scatter, floored by the photo's own: a star cloud is noisier than the sky around it.
    spread = ndimage.median_filter(np.abs(pink), window) * 1.4826
    return out, pink, np.maximum(spread, np.median(spread) + 1 / 512), window


def peaks(image, above, inside):
    top = (image == ndimage.maximum_filter(image, 5)) & above & inside
    labels, count = ndimage.label(top)
    return np.array(ndimage.center_of_mass(top, labels, np.arange(1, count + 1))).round().astype(int)


def detect(job, rgb, peak_snr=PEAK_SNR, pink_min=PINK, magenta_min=MAGENTA):
    """Rows of (column, row, flux, radius px) of the pink sources, and the pink share."""
    out, pink, noise, window = excess(job, rgb)
    height, width = pink.shape
    columns, rows = np.meshgrid(np.arange(width), np.arange(height))
    inside = np.hypot(*disc_plane(job, columns, rows)) < REACH
    red, green, blue = (ndimage.uniform_filter(out[..., c], 3) for c in range(3))
    with np.errstate(all="ignore"):
        share = (red - green) / red
        magenta = (blue - green) / red

    found = peaks(ndimage.gaussian_filter(pink, 0.7), (pink > peak_snr * noise) & (red > 0), inside)
    keep = []
    for r, c in found.reshape(-1, 2):
        if share[r, c] <= pink_min or magenta[r, c] <= magenta_min:
            continue
        half = window // 2
        top, left = max(r - half, 0), max(c - half, 0)
        patch = pink[top : r + half + 1, left : c + half + 1]
        labels, _ = ndimage.label(patch > 0.5 * pink[r, c])
        blob = labels == labels[r - top, c - left]
        area = blob.sum()
        # Twice the light above half maximum: all of a Gaussian's.
        keep.append((c, r, 2 * float(patch[blob].sum()), float(np.sqrt(area / np.pi))))

    light = out.mean(2)
    spread = np.median(np.abs(light)) * 1.4826 + 1 / 512
    bright = peaks(ndimage.gaussian_filter(light, 0.7), light > 5 * spread, inside)
    pinks = sum(share[r, c] > pink_min and magenta[r, c] > magenta_min for r, c in bright.reshape(-1, 2))
    return np.array(keep).reshape(-1, 4), float(pinks / max(len(bright), 1))


def main(job_path, out_path):
    with open(job_path) as handle:
        job = json.load(handle)
    found, share = detect(job, linear(job["photo"]))
    has_ha = share >= PINK_SHARE_WITH_HA
    x, z = disc_plane(job, found[:, 0], found[:, 1])
    pc_per_px = job["radiusKpc"] * 1000 / job["radiusPx"]
    order = np.argsort(-found[:, 2]) if has_ha else []
    with open(out_path, "w") as handle:
        json.dump(
            {
                "source": "photo",
                "hasHalpha": has_ha,
                "pinkShare": round(share, 3),
                "discRadiusPc": round(job["radiusKpc"] * 1000),
                # `flux` is linear photo light, a share of the list's total: not a luminosity.
                "columns": ["x", "z", "flux", "radiusPc"],
                "regions": [
                    [
                        round(float(x[i]), 4),
                        round(float(z[i]), 4),
                        float(f"{found[i, 2] / found[:, 2].sum():.3g}"),
                        int(round(float(found[i, 3] * pc_per_px))),
                    ]
                    for i in order
                ],
            },
            handle,
            separators=(",", ":"),
        )
    print(f"pink share {share:.3f}, H-alpha {has_ha}, {len(order)} regions")


if __name__ == "__main__":
    main(*sys.argv[1:3])
