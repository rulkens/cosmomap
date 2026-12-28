"""Where the dust is: a surface mask from warm colour, layers placed by the recipe's depth points,
half-thickness inflated from each layer's outline, and noise on the surface.

`fine` is the number of this grid's cells per cell of the coarse solve grid: every smoothing radius
and area below is written in coarse cells and scaled by it.
"""
from dataclasses import dataclass

import numpy as np
import torch
from PIL import Image, ImageDraw
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.linalg import spsolve

from grid import COARSE

WARM_RANGE = (-0.17, 0.06)
SURFACE_MIN_AREA = 90
LAYER_MIN_SOFT = 0.12
LAYER_MIN_CELLS = 20
MIN_HALF_THICKNESS_CELLS = 1.2
DEPTH_SOFTENING_PX2 = 900
DEPTH_POWER = 1.6
NO_SURFACE = -9.0


@dataclass
class Layer:
    depth: torch.Tensor  # z of the mid-surface, pc
    half: torch.Tensor  # half-thickness, pc
    edge: torch.Tensor  # soft coverage of the pixels this layer owns


@dataclass
class SurfaceMaps:
    soft: np.ndarray  # how much each pixel is a surface, 0..1
    layers: list
    detail: torch.Tensor  # high-passed luminance: relief on the visible face
    face_z: torch.Tensor  # z of the nearest surface per pixel, pc


def smoothstep(a, b, x):
    t = ((x - a) / (b - a)).clip(0, 1)
    return t * t * (3 - 2 * t)


def _polygon(points: list, size: tuple, cell: int) -> np.ndarray:
    image = Image.new("L", size, 0)
    ImageDraw.Draw(image).polygon([tuple(p) for p in points], fill=1)
    return np.asarray(image)[::cell, ::cell].astype(bool)


def _surface(warm: np.ndarray, recipe: dict, cell: int, fine: int) -> np.ndarray:
    soft = smoothstep(*WARM_RANGE, nd.gaussian_filter(warm, 0.6 * fine))
    for haze in recipe["haze"]:
        soft[_polygon(haze, tuple(recipe["image"]["sizePx"]), cell)[: soft.shape[0], : soft.shape[1]]] = 0
    labels, _ = nd.label(soft > 0.3)
    big = (np.bincount(labels.ravel()) > SURFACE_MIN_AREA * fine**2)[labels] & (labels > 0)
    grown = nd.binary_dilation(big, iterations=2 * fine).astype(float)
    soft = soft * nd.gaussian_filter(grown, fine)
    return nd.gaussian_filter(soft, 0.7 * fine)


def _pixel_coords(shape: tuple, cell: int) -> tuple:
    yy, xx = np.mgrid[0 : shape[0], 0 : shape[1]]
    return (xx * cell).astype(np.float32), (yy * cell).astype(np.float32)


def layer_depths(recipe: dict, shape: tuple, cell: int) -> np.ndarray:
    """Each layer's depth everywhere: inverse-distance weighting of its points."""
    xx, yy = _pixel_coords(shape, cell)
    depths = []
    for layer in recipe["layers"]:
        total, weighted = 0, 0
        for x, y, z in layer["points"]:
            weight = 1 / ((xx - x) ** 2 + (yy - y) ** 2 + DEPTH_SOFTENING_PX2) ** DEPTH_POWER
            total, weighted = total + weight, weighted + weight * z
        depths.append(nd.gaussian_filter(weighted / total, 2))
    return np.stack(depths).astype(np.float32)


def _owners(recipe: dict, shape: tuple, cell: int) -> list:
    """One mask per layer. A layer with an outline owns the outline; the others share the rest by
    nearest depth point. A layer named by another's `over` continues behind it."""
    layers = recipe["layers"]
    xx, yy = _pixel_coords(shape, cell)
    nearest, label = np.full(shape, np.inf), np.zeros(shape, int)
    for i, layer in enumerate(layers):
        if "outline" in layer:
            continue
        for x, y, _ in layer["points"]:
            d2 = (xx - x) ** 2 + (yy - y) ** 2
            label[d2 < nearest] = i
            nearest = np.minimum(nearest, d2)
    for i, layer in enumerate(layers):
        if "outline" in layer:
            inside = _polygon(layer["outline"], tuple(recipe["image"]["sizePx"]), cell)
            label[inside[: shape[0], : shape[1]]] = i
    owners = []
    for i, layer in enumerate(layers):
        own = label == i
        for j, front in enumerate(layers):
            if front.get("over") == layer["name"]:
                own |= label == j
        owners.append(own)
    return owners


def _inflate(mask: np.ndarray, cap: float) -> np.ndarray:
    """Circular cross-section from a mask: (lap - 1/cap^2) u = -2, half-thickness = sqrt(u), in cells."""
    height, width = mask.shape
    count = mask.sum()
    index = -np.ones(mask.shape, int)
    index[mask] = np.arange(count)
    ys, xs = np.nonzero(mask)
    rows, cols = [], []
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        j = index[(ys + dy).clip(0, height - 1), (xs + dx).clip(0, width - 1)]
        rows.append(np.nonzero(j >= 0)[0])
        cols.append(j[j >= 0])
    r, c = np.concatenate(rows), np.concatenate(cols)
    system = sp.csc_matrix((np.ones(len(r)), (r, c)), (count, count)) - sp.eye(count) * (4 + 1 / cap**2)
    u = np.zeros(mask.shape)
    u[mask] = np.maximum(spsolve(system.tocsc(), -2 * np.ones(count), permc_spec="MMD_AT_PLUS_A"), 0)
    return np.sqrt(u)


def surface_maps(
    linear: np.ndarray, warm: np.ndarray, depths: np.ndarray, recipe: dict, voxel_pc: float,
    cell: int, device,
) -> SurfaceMaps:
    fine = COARSE // cell
    shape = warm.shape
    tensor = lambda a: torch.tensor(np.ascontiguousarray(a), dtype=torch.float32, device=device)
    soft = _surface(warm, recipe, cell, fine)
    cell_pc = cell * voxel_pc
    face = np.full(shape, NO_SURFACE, np.float32)
    layers = []
    for depth, own in zip(depths, _owners(recipe, shape, cell)):
        mask = own & (soft > LAYER_MIN_SOFT)
        if mask.sum() < LAYER_MIN_CELLS * fine**2:
            continue
        cap = recipe["dust"]["maxHalfThicknessPc"] / cell_pc
        half = nd.gaussian_filter(_inflate(mask, cap), 0.8 * fine) * cell_pc
        half = np.maximum(half, MIN_HALF_THICKNESS_CELLS * COARSE * voxel_pc)
        edge = nd.gaussian_filter(own.astype(float), 0.8 * fine) * soft
        layers.append(Layer(tensor(depth), tensor(half), tensor(edge)))
        face = np.where(mask, np.maximum(face, depth + half), face)
    face = np.where(face == NO_SURFACE, recipe["zRangePc"][1], face)

    lum = nd.gaussian_filter(linear.mean(-1), 0.6)
    around = nd.gaussian_filter(lum, 5 * fine)
    detail = np.clip((lum - around) / (around + 0.02), -1, 1.5)
    return SurfaceMaps(soft, layers, tensor(detail), tensor(nd.gaussian_filter(face, 1.5 * fine)))


def density(maps: SurfaceMaps, z: torch.Tensor, n1: torch.Tensor, n2: torch.Tensor) -> torch.Tensor:
    """Dust, (z, row, col), in units of the recipe's peak extinction (noise can take it past 1)."""
    z = z[:, None, None]
    rho = torch.zeros_like(n1)
    clump = torch.exp(0.55 * n1 + 0.30 * n2 - 0.2).clamp(max=3.2)
    for layer in maps.layers:
        front = torch.sigmoid((z - layer.depth) / (0.3 * layer.half))
        wobble = 0.10 * n1 * layer.half.clamp(max=0.12) / 0.12
        phi = 1 - ((z - layer.depth - wobble) / layer.half) ** 2
        phi += 0.36 * n1 + 0.10 * n2 + 0.28 * maps.detail * front
        here = smoothstep(0, 0.45, phi) * layer.edge**1.3 * clump
        rho = torch.maximum(rho, here)
    return rho


def frame_cut(x: torch.Tensor, y: torch.Tensor, n1: torch.Tensor) -> torch.Tensor:
    """Ragged fade of the dust at the image border; x, y in -1..1."""
    ex = torch.minimum(x + 1, 1 - x)
    ey = torch.minimum(y + 1, 1 - y)
    return smoothstep(0, 1, (torch.minimum(ex, ey * 1.7) + 0.05 * n1 - 0.02) / 0.16)


def frame_envelope(x: torch.Tensor, y: torch.Tensor, z: torch.Tensor) -> torch.Tensor:
    """Rounded-box fade of the gas, so it has no flat faces."""
    radius = torch.sqrt(torch.sqrt(x.abs() ** 4 + y.abs() ** 4 + z.abs() ** 4))
    return 1 - smoothstep(0, 1, (radius - 0.70) / 0.30)
