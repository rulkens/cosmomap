# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "astropy", "pillow"]
# ///
"""writePresetLight.py <galaxyDustDir> <lightDir> <id>...

`<lightDir>/<id>.json` (buildSharpLight.py) as `<id>/measured/photoLight.json` and `centre.json`.
The galaxy's total light stays the one those files stated; the new shares divide it.
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "fullExtent"), os.path.join(HERE, "donors")]
import extractGalaxyLight as light
import splitGalaxyCentres as centres


def main(dust_dir, light_dir, *ids):
    for galaxy in ids:
        with open(os.path.join(light_dir, galaxy + ".json")) as handle:
            guide = json.load(handle)["f"]["lightGuide"]
        measured = os.path.join(dust_dir, galaxy, "measured")
        read = lambda name: json.load(open(os.path.join(measured, name + ".json")))
        before = {**read("photoLight"), **read("centre")}
        total = sum(before[f"{part}.light"]["value"] for part in ("disc", "bulge", "bar"))
        source = {"kind": "measured", "from": "the photo over the renderer's dust"}
        centre = centres.centre_measurements(guide, source)
        light.write_photo_light(measured, guide, before["maps.edge"]["value"], source)
        parts = ("bulge.light", "bar.light")
        disc = 1 - sum(centre[part]["value"] for part in parts)
        for part in parts:
            centre[part] = {"value": centre[part]["value"] * total, "source": source}
        path = os.path.join(measured, "photoLight.json")
        with open(path) as handle:
            photo = json.load(handle)
        photo["disc.light"] = {"value": disc * total, "source": source}
        if "dimming" in guide:
            photo["dimming"] = {"value": guide["dimming"], "source": source}
        with open(path, "w") as handle:
            json.dump(photo, handle)
        with open(os.path.join(measured, "centre.json"), "w") as handle:
            json.dump(centre, handle)
        print(galaxy, "disc", round(disc, 3), "bulge", round(centre["bulge.light"]["value"] / total, 3))


if __name__ == "__main__":
    main(*sys.argv[1:])
