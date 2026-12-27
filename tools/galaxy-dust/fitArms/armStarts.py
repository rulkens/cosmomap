"""
armStarts.py: the curves a fit starts from, in full-extent radii. Hand annotations (arms, with the
spurs of spurs/) win over the tracer's derived/trace.json, which wins over measured/trace.json.
Hand and derived radii count in the dust seed's footprint; a preset's trace already in full radii.
"""

import json
import os
from sampleCurve import dense_curves


def read(path):
    if not os.path.exists(path):
        return None
    with open(path) as handle:
        return json.load(handle)


def footprint_scale(seed, extents, galaxy):
    entry = next((e for e in seed if e["id"] == galaxy), None)
    extent = next((e for e in extents if e["id"] == galaxy), None)
    if not entry or not extent:
        return 1.0
    return entry["discRadiusPx"] * entry["pixelScaleArcsec"] / extent["fullRadiusArcsec"]


def scaled(curves, scale, origin):
    return [
        {
            "kind": c["kind"],
            "origin": origin,
            "nodes": [
                {**n, "radius": n["radius"] * scale, "width": n["width"] * scale} for n in c["nodes"]
            ],
        }
        for c in curves
        if len(c["nodes"]) > 1
    ]


def hand_curves(seeds, dust_id, scale):
    folder = os.path.join(seeds, "galaxy_structures")
    main = dense_curves(read(os.path.join(folder, f"dust-{dust_id}.json")))
    extra = dense_curves(read(os.path.join(folder, "spurs", f"dust-{dust_id}.json")))
    drawn = main if any(c["kind"] == "arm" for c in main) else [c for c in extra if c["kind"] == "arm"] + main
    return scaled(drawn + [c for c in extra if c["kind"] == "spur"], scale, "hand")


def start_curves(work, effort, galaxy):
    """`<work>/<id>/start.json`, arms another ridge follower traced in full radii, comes first; the
    hand's spurs and bar lanes stay."""
    seeds = os.path.join(effort, "data", "seeds")
    seed = read(os.path.join(seeds, "galaxy_dust.seed.json"))
    extents = read(os.path.join(seeds, "galaxy_extents.seed.json"))
    scale = footprint_scale(seed, extents, galaxy)
    hand = hand_curves(seeds, galaxy, scale)
    given = read(os.path.join(work, galaxy, "start.json"))
    if given:
        rest = [c for c in hand if c["kind"] != "arm"]
        return scaled(given, 1.0, "ridge trace") + rest, "tracer"
    if any(c["kind"] == "arm" for c in hand):
        return hand, "hand"
    folder = os.path.join(effort, "data", "raw", "galaxy-dust", galaxy)
    derived = read(os.path.join(folder, "derived", "trace.json"))
    if derived and any(n for c in derived["curves"] for n in c["nodes"]) and any(e["id"] == galaxy for e in seed):
        return scaled(derived["curves"], scale, "tracer"), "tracer"
    measured = read(os.path.join(folder, "measured", "trace.json"))
    return scaled(measured["arms"]["value"], 1.0, "preset image trace"), "preset image trace"
