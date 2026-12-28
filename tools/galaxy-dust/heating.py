"""
heating.py: takes the share of an 8 um glow that star formation heats out of it, before it is
read as dust. Leroy+2023 (ApJL 944, L9, eq. 12): I(7.7 um) = c I(CO) + h I(H-alpha, corrected),
with h fitted over all its targets (table 5). Only the h term is used: the rest is the gas.
"""

import json
import os

import numpy as np
from scipy import ndimage

# MJy/sr per erg/s/cm2/sr.
H = 1.318e5
# erg/s/cm2/sr of one Lsun/pc2 seen face on.
INTENSITY = 3.828e33 / 3.0857e18**2 / (4 * np.pi)
# A_Halpha per A_V, for the map's observed H-alpha: the catalogue's K_Halpha / R_V.
A_HA_PER_A_V = 2.52 / 3.1
# The least of a glow that stays gas. Table 5's galaxies give CO 0.40-0.62 of it in the median; a
# pixel may hold less, but H-alpha alone accounting for all of it says the h term overshoots there.
GAS_FLOOR = 0.25


def read(folder, name):
    with open(os.path.join(folder, "derived", name)) as handle:
        return json.load(handle)


def disc_pc(entry):
    return entry["discRadiusPx"] * entry["pixelScaleArcsec"] / 206265 * entry["distanceMpc"] * 1e6


def heated_light(entry, folder, x, y):
    """The heated 8 um light (MJy/sr) at disc points of `entry`, and the H-alpha map's resolution
    in pc; None where the galaxy has no H-alpha map."""
    if not os.path.exists(os.path.join(folder, "derived", "halpha.f32")):
        return None
    meta = read(folder, "halpha.json")
    halpha = np.fromfile(os.path.join(folder, "derived", "halpha.f32"), np.float32).reshape(meta["rings"], meta["az"])
    # The map's disc radius is its own seed row's, not the caller's.
    scale = disc_pc(entry) / meta["discRadiusPc"]
    u, v = x * scale, y * scale
    radius = np.hypot(u, v)
    ring = meta["rings"] * (1 - np.log(np.maximum(radius, meta["rMin"])) / np.log(meta["rMin"])) - 0.5
    turn = np.mod(np.arctan2(v, u), 2 * np.pi) / (2 * np.pi) * meta["az"] - 0.5
    at = [np.clip(ring, 0, meta["rings"] - 1), turn]
    seen = ndimage.map_coordinates(halpha, at, order=1, mode="grid-wrap") * (radius <= 1)
    # One extinction for the galaxy: the median of its HII regions', from their Balmer decrements.
    a_v = meta.get("hiiAv")
    if a_v is None:
        a_v = float(np.median([region[5] for region in read(folder, "hii.json")["regions"]]))
    corrected = seen * 10 ** (0.4 * A_HA_PER_A_V * a_v)
    sky = corrected * INTENSITY / np.cos(np.radians(entry["inclinationDeg"]))
    return (H * sky).astype(np.float32), meta["resolutionPc"]


def gas_share(image, covered, light, resolution_pc, pixel_pc):
    """`image` (8 um sky MJy/sr) less its heated share, at least GAS_FLOOR of it left. The share is
    read at the H-alpha map's resolution and scales the image, so finer structure keeps its shape."""
    sigma_px = resolution_pc / 2.355 / pixel_pc
    weight = ndimage.gaussian_filter(covered.astype(np.float32), sigma_px)
    soft = ndimage.gaussian_filter(np.where(covered, image, 0).astype(np.float32), sigma_px)
    heated = light / np.maximum(soft / np.maximum(weight, 1e-6), 1e-6)
    return (image * np.clip(1 - heated, GAS_FLOOR, 1)).astype(np.float32)
