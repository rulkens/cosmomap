"""The bake's geometry: level 0's padded grid, the ray grid the solve runs on, and the maps between.

Ray coordinates are (image pixel, image pixel, z): a column is one line of sight from the Sun.
Box coordinates are what is written: x image right, y image UP, z towards the Sun, in pc.
"""
import math
from dataclasses import dataclass

import numpy as np
import torch
import torch.nn.functional as F

COARSE = 4  # image pixels (and level-0 voxels) per cell of the grid the solve runs on
# The builders' crop rule is x, y in 96s and z in 8s; z takes 48s so that whole bricks fill it.
PAD = (96, 96, 48)
ARCMIN_RAD = math.pi / (180 * 60)


@dataclass(frozen=True)
class Grid:
    voxel_pc: float
    distance_pc: float  # Sun to the cluster plane
    image_w: int
    image_h: int
    dims: tuple  # level 0, (x, y, z)
    z_low_pc: float

    @staticmethod
    def of(recipe: dict, distance_pc: float) -> "Grid":
        width, height = recipe["image"]["sizePx"]
        voxel = recipe["image"]["widthArcmin"] * ARCMIN_RAD * distance_pc / width
        far, near = recipe["zRangePc"]
        dims = tuple(
            math.ceil(size / pad) * pad
            for size, pad in zip((width, height, (near - far) / voxel), PAD)
        )
        return Grid(voxel, distance_pc, width, height, dims, (far + near) / 2 - dims[2] * voxel / 2)

    def ray_shape(self, cell: int) -> tuple:
        return self.dims[2] // cell, self.image_h // cell, self.image_w // cell

    def z_centres(self, cell: int, device, k0: int = 0, k1: int = None) -> torch.Tensor:
        k1 = self.dims[2] // cell if k1 is None else k1
        k = torch.arange(k0, k1, dtype=torch.float32, device=device)
        return self.z_low_pc + (k + 0.5) * cell * self.voxel_pc

    def half_image_pc(self) -> tuple:
        return self.image_w * self.voxel_pc / 2, self.image_h * self.voxel_pc / 2


def _centres(count: int, size: float, device) -> torch.Tensor:
    return (torch.arange(count, dtype=torch.float32, device=device) + 0.5 - count / 2) * size


def ray_to_box(grid: Grid, field: torch.Tensor, cell: int, z: torch.Tensor) -> torch.Tensor:
    """(C, z, row, col) on rays, row 0 at the image top, to (C, x, y, z) in the box."""
    nx, ny = grid.dims[0] // cell, grid.dims[1] // cell
    half_w, half_h = grid.half_image_pc()
    scale = (grid.distance_pc / (grid.distance_pc - z))[:, None]
    u = _centres(nx, cell * grid.voxel_pc, z.device)[None] * scale / half_w
    v = -_centres(ny, cell * grid.voxel_pc, z.device)[None] * scale / half_h
    where = torch.stack([u[:, None].expand(-1, ny, -1), v[:, :, None].expand(-1, -1, nx)], -1)
    slices = F.grid_sample(field.transpose(0, 1), where, align_corners=False)
    return slices.permute(1, 3, 2, 0)


def box_to_ray(grid: Grid, box: torch.Tensor, cell: int) -> torch.Tensor:
    """(C, x, y, z) box level to (C, z, row, col) on the rays of that level's image."""
    nx, ny, nz = box.shape[1:]
    height, width = grid.image_h // cell, grid.image_w // cell
    z = grid.z_centres(cell, box.device)
    scale = ((grid.distance_pc - z) / grid.distance_pc)[:, None]
    half_x, half_y = nx * cell * grid.voxel_pc / 2, ny * cell * grid.voxel_pc / 2
    u = _centres(width, cell * grid.voxel_pc, box.device)[None] * scale / half_x
    v = -_centres(height, cell * grid.voxel_pc, box.device)[None] * scale / half_y
    where = torch.stack([u[:, None].expand(-1, height, -1), v[:, :, None].expand(-1, -1, width)], -1)
    return F.grid_sample(box.permute(3, 0, 2, 1), where, align_corners=False).transpose(0, 1)


def lerp_planes(coarse: torch.Tensor, k0: int, k1: int, cells: int) -> torch.Tensor:
    """Planes k0..k1 of a grid `cells` times finer in z, from (..., z, row, col)."""
    k = torch.arange(k0, k1, dtype=torch.float32, device=coarse.device)
    at = ((k + 0.5) / cells - 0.5).clamp(0, coarse.shape[-3] - 1)
    low = at.floor().long()
    high = (low + 1).clamp(max=coarse.shape[-3] - 1)
    t = (at - low)[:, None, None]
    return torch.lerp(coarse.index_select(-3, low), coarse.index_select(-3, high), t)


def enlarge(maps: torch.Tensor, size: tuple) -> torch.Tensor:
    """Bilinear resize of the last two axes."""
    lead = maps.shape[:-2]
    flat = maps.reshape(1, -1, *maps.shape[-2:])
    return F.interpolate(flat, size=size, mode="bilinear", align_corners=False).reshape(*lead, *size)


def block_mean(a: np.ndarray, n: int) -> np.ndarray:
    x, y, z = (s // n for s in a.shape)
    return a.reshape(x, n, y, n, z, n).mean((1, 3, 5), dtype=np.float32)
