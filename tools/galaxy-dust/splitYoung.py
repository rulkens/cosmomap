"""
young_light: the young light in a dust-free g, r pixel. The light is two populations, an old one of
the galaxy's own g/r and a young one of the colour the renderer draws it in; only the young one's r
lifts g over the old colour, by (young - old) of itself. What is left is the old light, so g and r
stay what they were.
"""

import numpy as np

# `YOUNG_GR` of unmeasuredColour.constants.ts.
YOUNG_GR = -0.04
YOUNG_RATIO = 10 ** (-0.4 * YOUNG_GR)


def young_light(excess, light, old_ratio):
    """`excess` is g - old_ratio * r, clipped at nothing; `light`, the g, r mean, caps the result.
    An old colour as blue as the young one (an irregular) would ask for any amount."""
    share = (YOUNG_RATIO + 1) / 2 / max(YOUNG_RATIO - old_ratio, 0.1)
    return np.minimum(excess * share, light)
