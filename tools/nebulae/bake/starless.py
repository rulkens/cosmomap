"""The press image without its stars: linear RGB and a warm-chroma map at the recipe's image size."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.morphology import reconstruction

WORK_SCALE = 2  # stars are cut out at twice the recipe's image size
DOME_HEIGHT = 0.13  # how far below a peak the reconstruction starts
DOME_CORE = 0.085  # a pixel standing this far above its surroundings is part of a star
STAR_MAX_AREA = 900  # px at work scale; bigger domes are structure
BIG_STAR_WIDTH = 9
SPIKE_ANGLES_DEG = (90, 30, 150)  # Webb's six diffraction spikes
# Webb's short horizontal pair shows only on the brightest stars, those with long spikes.
HORIZONTAL_SPIKE_ABOVE_PX = 60
SPIKE_HALF_WIDTH = 7
FILL_SIGMAS = (2, 4, 8, 16, 32, 80)
FILL_MIN_WEIGHT = 0.12


def _found_stars(rgb: np.ndarray) -> np.ndarray:
    """Peaks above their surroundings, whatever their size; long rims are ridges and survive."""
    lum = rgb.mean(2)
    dome = lum - reconstruction(np.maximum(lum - DOME_HEIGHT, 0), lum, method="dilation")
    labels, _ = nd.label(dome > DOME_CORE)
    area = np.bincount(labels.ravel())
    keep = area < STAR_MAX_AREA
    keep[0] = False
    core = keep[labels]
    size = np.where(core, np.sqrt(area[labels]), 0)
    wide = nd.binary_dilation(core & (size > BIG_STAR_WIDTH), iterations=5)
    return nd.binary_dilation(core, iterations=2) | wide


def _listed_stars(stars: list, shape: tuple) -> np.ndarray:
    yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]]
    mask = np.zeros(shape, bool)
    for star in stars:
        dx, dy = xx - WORK_SCALE * star["x"], yy - WORK_SCALE * star["y"]
        mask |= dx**2 + dy**2 < (WORK_SCALE * star["r"]) ** 2
        length = star.get("spike")
        if not length:
            continue
        horizontal = (0,) if length > HORIZONTAL_SPIKE_ABOVE_PX else ()
        for angle in SPIKE_ANGLES_DEG + horizontal:
            t = np.deg2rad(angle)
            along = dx * np.cos(t) - dy * np.sin(t)
            across = -dx * np.sin(t) - dy * np.cos(t)
            mask |= (np.abs(along) < WORK_SCALE * length) & (np.abs(across) < SPIKE_HALF_WIDTH)
    return mask


def _fill(rgb: np.ndarray, holes: np.ndarray) -> np.ndarray:
    """Each hole takes the normalised blur of what surrounds it, smallest radius that reaches."""
    weight = (~holes).astype(np.float32)
    filled = rgb * weight[..., None]
    have = weight > 0
    for sigma in FILL_SIGMAS:
        reach = nd.gaussian_filter(weight, sigma)
        floor = FILL_MIN_WEIGHT if sigma < FILL_SIGMAS[-1] else 0
        use = ~have & (reach > floor)
        if not use.any():
            continue
        for c in range(3):
            blurred = nd.gaussian_filter(rgb[..., c] * weight, sigma)
            filled[..., c][use] = (blurred / np.maximum(reach, 1e-9))[use]
        have |= use
    return filled


def starless_image(image_path: str, recipe: dict) -> tuple:
    """(sRGB in 0..1, linear RGB, warm chroma), all (h, w[, 3]) float32."""
    width, height = recipe["image"]["sizePx"]
    Image.MAX_IMAGE_PIXELS = None
    work = (width * WORK_SCALE, height * WORK_SCALE)
    image = Image.open(image_path).convert("RGB").resize(work, Image.BOX)
    rgb = np.asarray(image, np.float32) / 255
    holes = _found_stars(rgb) | _listed_stars(recipe["stars"], rgb.shape[:2])
    filled = _fill(rgb, holes)
    small = filled.reshape(height, WORK_SCALE, width, WORK_SCALE, 3).mean((1, 3))
    small = np.stack([nd.median_filter(small[..., c], 5) for c in range(3)], -1)
    linear = np.where(small <= 0.04045, small / 12.92, ((small + 0.055) / 1.055) ** 2.4)
    r, g, b = (nd.gaussian_filter(small[..., c], 1.2) for c in range(3))
    warm = (r - b) / (r + g + b + 0.12)
    return small.clip(0, 1), linear.astype(np.float32), warm.astype(np.float32)
