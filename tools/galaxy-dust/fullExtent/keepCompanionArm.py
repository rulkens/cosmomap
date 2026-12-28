#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy"]
# ///
"""
keepCompanionArm.py <earlierMeasuredDir> <measuredDir> <companionX> <companionZ>
The arm that reaches to a large companion keeps the light of an earlier, accepted build: the two
are mixed round the companion's azimuth into `<measuredDir>`'s maps, fading along the arm so that
it ends softly. Past END the arm's last stretch is mirrored on, dimming, so no cut shows. Run once, on a fresh build (M51: -0.72 0.32).
"""

import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import galaxyMap  # noqa: E402

# Degrees from the companion's azimuth, along the arm: the earlier light starts to come in, is
# whole, starts to leave and is gone.
ALONG = (-61, -45, 14, 51)
# Disc radii over which it comes in from the inside.
RADIUS = (0.55, 0.7)
# Where the photo's arm stops dead (degrees from the companion), over how many degrees its mirror
# image dies out, and the radii from which the arm (not the gap inside it) is carried on.
END, TAIL, TAIL_RADIUS = 40, 35, (0.7, 0.8)
MAPS = ("maps.young", "maps.old")


def smooth(start, end, value):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def read(folder, name):
    path = os.path.join(folder, name + ".json")
    if not os.path.exists(path):
        return None
    with open(path) as handle:
        return json.load(handle)


def values(record):
    grid = record["value"]["grid"]
    return galaxyMap.codes(record["value"]).reshape(grid["rings"], grid["columns"]).astype(np.float64)


def coded(record, codes):
    return {**record, "value": galaxyMap.stored(codes, record["value"]["grid"])}


def main(earlier_dir, measured_dir, x, z):
    disc_light = {
        "earlier": read(earlier_dir, "photoLight")["disc.light"]["value"],
        "new": read(measured_dir, "photoLight")["disc.light"]["value"],
    }
    grid = read(measured_dir, "photoLight")["maps.old"]["value"]["grid"]
    rings, columns = grid["rings"], grid["columns"]
    radius = grid["rMin"] ** (1 - (np.arange(rings) + 0.5) / rings)
    azimuth = (np.arange(columns) + 0.5) * 360 / columns
    turn = (azimuth - np.degrees(np.arctan2(float(z), float(x))) + 180) % 360 - 180
    window = smooth(*ALONG[:2], turn) * (1 - smooth(*ALONG[2:], turn))
    weight = smooth(*RADIUS, radius)[:, None] * window[None, :]
    past = turn - END
    back = np.arange(columns) - np.round(2 * np.clip(past, 0, TAIL) * columns / 360).astype(int)
    tail = (past > 0) * (1 - smooth(0, TAIL, past))[None, :] * smooth(*TAIL_RADIUS, radius)[:, None]
    # How much of each cell the carried-on arm supplies: the colour follows it.
    carried = np.zeros_like(weight)
    area = np.broadcast_to((radius**2)[:, None], weight.shape)
    mean = lambda a: float((a * area).sum() / area.sum())

    total = None
    # The young map's file last: the document draws from it, so its total is the disc's.
    for name in ("photoLight", "youngLight"):
        new, earlier = read(measured_dir, name), read(earlier_dir, name)
        if new is None:
            continue
        light = {}
        for side, record, files in (("new", new, measured_dir), ("earlier", earlier, earlier_dir)):
            share = record["disc.youngShare"]["value"]
            for key, part in zip(MAPS, (share, 1 - share)):
                v = (values(record[key]) / 255) ** 2
                light[side, key] = disc_light[side] * part * v / mean(v)
        mixed = {key: (1 - weight) * light["new", key] + weight * light["earlier", key] for key in MAPS}
        for key in MAPS:
            onward = tail * mixed[key][:, back % columns]
            if key == "maps.old":
                carried = np.clip(1 - mixed[key] / np.maximum(onward, 1e-12), 0, 1)
            mixed[key] = np.maximum(mixed[key], onward)
            new[key] = coded(new[key], galaxyMap.light_codes(mixed[key] / mixed[key].max()))
        young, old = (mean(mixed[key]) for key in MAPS)
        new["disc.youngShare"]["value"] = young / (young + old)
        total = young + old
        with open(os.path.join(measured_dir, name + ".json"), "w") as handle:
            json.dump(new, handle)

    photo, before = read(measured_dir, "photoLight"), read(earlier_dir, "photoLight")
    colour = (1 - weight) * values(photo["maps.colour"]) + weight * values(before["maps.colour"])
    colour = (1 - carried) * colour + carried * colour[:, back % columns]
    photo["maps.colour"] = coded(photo["maps.colour"], np.round(colour))
    photo["disc.light"]["value"] = total
    with open(os.path.join(measured_dir, "photoLight.json"), "w") as handle:
        json.dump(photo, handle)
    print("companion arm kept: disc light", round(disc_light["new"], 4), "->", round(total, 4))


if __name__ == "__main__":
    main(*sys.argv[1:5])
