#!/usr/bin/env python3
"""
installArmFit.py: puts fitted galaxies into a repo's data. Copies <work>/<id>/full/ to
data/raw/galaxy-dust/<id>/full/, which the curator lists as `full-<id>`. With --measured it also
writes measured/trace.json: the curves of a saved `full-<id>` annotation, else the fit's.
Usage: python3 installArmFit.py <work> <repo> [--measured] <id>...
"""

import json
import os
import shutil
import sys

from sampleCurve import dense_curves


def read(path):
    with open(path) as handle:
        return json.load(handle)


def main(work, repo, *names):
    measured = "--measured" in names
    for galaxy in (n for n in names if n != "--measured"):
        folder = os.path.join(repo, "data", "raw", "galaxy-dust", galaxy)
        shutil.copytree(os.path.join(work, galaxy, "full"), os.path.join(folder, "full"), dirs_exist_ok=True)
        if not measured:
            print("installed", galaxy)
            continue
        owned = os.path.join(repo, "data", "seeds", "galaxy_structures", f"full-{galaxy}.json")
        curves = dense_curves(read(owned)) if os.path.exists(owned) else None
        source = f"owner's full-disc annotation full-{galaxy}" if curves else "arm fit on the full-extent light"
        curves = curves or read(os.path.join(folder, "full", "trace.json"))["curves"]
        arms = {
            "value": curves,
            "source": {"kind": "measured", "from": source, "frameRadiusKpc": read(os.path.join(work, galaxy, "info.json"))["radiusKpc"]},
        }
        os.makedirs(os.path.join(folder, "measured"), exist_ok=True)
        with open(os.path.join(folder, "measured", "trace.json"), "w") as handle:
            json.dump({"arms": arms}, handle)
        print("installed", galaxy, "with measured/trace.json:", source)


if __name__ == "__main__":
    main(*sys.argv[1:])
