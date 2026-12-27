"""
galacticReddening: what the Milky Way's dust takes from g more than from r on the way to a galaxy,
as the factor a survey's g band is brightened by. r is left alone: the light's total is scaled to a
published magnitude that is already corrected, so only the colour is at stake.
"""

import json
import os

SEED = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../data/seeds/galaxy_magnitudes.seed.json")
# HyperLEDA's `ag`, the seed's B-band `foreground`, over Schlegel+1998's E(B-V): their A_B (4.315
# per mag), which IRSA's map gives back to 0.002 mag.
B_PER_EBV = 4.315
# (R_g, R_r), mag per mag of Schlegel+1998's E(B-V): Schlafly & Finkbeiner 2011, table 6, R_V 3.1
# (DES for the Legacy cameras); SkyMapper is not in it: Wolf+2018.
COEFFICIENTS = {
    "legacy": (3.237, 2.176),
    "sdss": (3.303, 2.285),
    "panstarrs": (3.172, 2.271),
    "skymapper": (2.986, 2.288),
}


def green_gain(galaxy, survey):
    with open(SEED) as handle:
        entry = next(entry for entry in json.load(handle) if entry["id"] == galaxy)
    green, red = COEFFICIENTS[survey]
    return 10 ** (0.4 * (green - red) * entry["foreground"] / B_PER_EBV)
