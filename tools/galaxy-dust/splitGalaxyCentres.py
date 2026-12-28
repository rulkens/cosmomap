# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""
splitGalaxyCentres.py: gives a galaxy's light guide its bulge and bar, split off its own light
(no photo needed), and writes them as `<id>/measured/centre.json`.
Usage: uv run --script tools/galaxy-dust/splitGalaxyCentres.py <id>/derived/light.json...
A guide already split is written out as it is; a square one is left alone.
"""

import json
import os
import sys

import numpy as np
from scipy import ndimage

import galaxyMap
from splitGalaxyCentre import split_galaxy_centre

# Samples a side of the grid the centre is fitted on, over radius 1.
CENTRE = 1201
# Disc radius assumed where no extent.json names one: only bounds the bulge's width.
DISC_KPC = 10
# g-r a colour byte spans: extractGalaxyLight.py's COLOUR_RANGE.
COLOUR_RANGE = (-0.2, 1.4)


def radii(rings, r_min):
    return r_min ** (1 - (np.arange(rings) + 0.5) / rings)


def split_guide(guide, disc_kpc):
    """Moves the bulge and the bar out of the guide's old light into its own records."""
    rings, az, r_min = guide["rings"], guide["az"], guide["rMin"]
    decode = lambda key: (guide[key + "Max"] * (np.array(guide[key]) / 255) ** 2).reshape(rings, az)
    old, young = decode("old"), decode("young")

    def on_grid(cells, x, y):
        ring = (1 - np.log(np.maximum(np.hypot(x, y), r_min)) / np.log(r_min)) * rings - 0.5
        turn = np.mod(np.arctan2(y, x), 2 * np.pi) / (2 * np.pi) * az - 0.5
        # One column wrapped on each side, so the fit sees no seam along +x.
        wrapped = np.concatenate([cells[:, -1:], cells, cells[:, :1]], axis=1)
        return ndimage.map_coordinates(wrapped, [ring, turn + 1], order=1, mode="nearest")

    side = np.linspace(-1, 1, CENTRE)
    x, y = np.meshgrid(side, side)
    light = on_grid(old, x, y)
    good = np.hypot(x, y) < 1
    bulge, bar, taken = split_galaxy_centre(x, y, light, good, 0.0, r_min, disc_kpc)

    ring_radius = radii(rings, r_min)
    angle = (np.arange(az) + 0.5) * 2 * np.pi / az
    cx, cy = np.outer(ring_radius, np.cos(angle)), np.outer(ring_radius, np.sin(angle))
    at = [(cy + 1) / 2 * (CENTRE - 1), (cx + 1) / 2 * (CENTRE - 1)]
    old = np.maximum(old - ndimage.map_coordinates(taken, at, order=1), 0)
    # The shares were of the old light; the renderer reads them of old and young together.
    area = ring_radius[:, None] ** 2
    of_all = float((decode("old") * area).sum() / ((decode("old") + young) * area).sum())
    bulge["share"] *= of_all

    low, high = COLOUR_RANGE
    colour = low + (high - low) * np.array(guide["colour"]).reshape(rings, az) / 255 if "colour" in guide else None

    def gr_over(pick):
        return 0.68 if colour is None or not pick.any() else round(float(np.median(colour[pick])), 3)

    reach = ring_radius[:, None] * np.ones(az)
    bulge["shells"] = [
        [sigma, share, gr_over((reach > 0.6 * sigma) & (reach < 1.6 * max(sigma, 2 * r_min)))]
        for sigma, share in bulge["shells"]
    ]
    guide["bulge"] = bulge
    if bar:
        bar["share"] *= of_all
        bar["gr"] = gr_over(reach < bar["length"])
        guide["bar"] = bar
    top = float(old.max())
    guide["oldMax"] = top
    guide["old"] = galaxyMap.light_codes(old / top).ravel().tolist()


def half_light_radius(shells):
    """The radius holding half the light of concentric round Gaussians seen along their axis."""
    total = sum(share for _, share, *_ in shells)
    low, high = 0.0, 2 * max(sigma for sigma, *_ in shells)
    for _ in range(60):
        radius = (low + high) / 2
        held = sum(share * (1 - np.exp(-(radius**2) / (2 * sigma**2))) for sigma, share, *_ in shells)
        low, high = (radius, high) if held < total / 2 else (low, radius)
    return (low + high) / 2


def centre_measurements(guide, source):
    """The guide's bulge and bar as centre.json; `light` as a share of all the galaxy's light."""
    value = lambda v, unit=None: {"value": v, "source": source, **({"unit": unit} if unit else {})}
    bulge, bar = guide["bulge"], guide.get("bar")
    out = {}
    shells = bulge.get("shells") or []
    total = sum(share for _, share, _ in shells)
    radius = half_light_radius(shells) if shells else 0
    gr = sum(share * colour for _, share, colour in shells) / total if total else 0
    out["bulge.light"] = value(bulge["share"] * total, "share")
    out["bulge.radius"] = value(radius, "share")
    out["bulge.flattening"] = value(bulge["flattening"])
    out["bulge.gr"] = value(gr)
    out["bulge.shells"] = value(
        [{"sigma": s / radius, "share": share / total, "gr": colour - gr} for s, share, colour in shells]
    )
    blobs = (bar or {}).get("blobs") or []
    whole = sum(blob[4] for blob in blobs)
    wide, tall = max((b[2] for b in blobs), default=0), max((b[3] for b in blobs), default=0)
    out["bar.light"] = value(bar["share"] * whole if blobs else 0, "share")
    out["bar.length"] = value(bar["length"] if blobs else 0, "share")
    out["bar.width"] = value(wide, "share")
    out["bar.height"] = value(tall, "share")
    out["bar.angle"] = value(bar["angle"] if blobs else 0, "radians")
    out["bar.gr"] = value(bar["gr"] if blobs else 0)
    out["bar.blobs"] = value(
        [
            {"offset": o / bar["length"], "along": a / bar["length"], "across": c / wide, "polar": p / tall, "share": s / whole}
            for o, a, c, p, s in blobs
        ]
    )
    return out


def main(*paths):
    for path in paths:
        with open(path) as handle:
            light = json.load(handle)
        if light.get("grid") == "square":
            print(path, "left alone")
            continue
        folder = os.path.dirname(os.path.dirname(os.path.abspath(path)))
        measured = os.path.join(folder, "measured")
        extent = os.path.join(measured, "extent.json")
        disc_kpc = DISC_KPC
        if os.path.exists(extent):
            with open(extent) as handle:
                disc_kpc = json.load(handle)["radiusKpc"]["value"]
        if "bulge" not in light:
            split_guide(light, disc_kpc)
            with open(path, "w") as handle:
                json.dump(light, handle)
        os.makedirs(measured, exist_ok=True)
        with open(os.path.join(measured, "centre.json"), "w") as handle:
            json.dump(centre_measurements(light, {"kind": "measured", "from": "the light guide's centre"}), handle)
        bar = light.get("bar")
        print(path, "bulge", round(light["bulge"]["share"], 2), "bar", round(bar["share"], 2) if bar else None)


if __name__ == "__main__":
    main(*sys.argv[1:])
