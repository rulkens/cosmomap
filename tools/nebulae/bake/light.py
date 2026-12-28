"""The cluster's light in the dust: march from every other voxel towards it through the density."""
import numpy as np
import torch
import torch.nn.functional as F

from grid import COARSE, Grid

SHADOW_DEPTH = 0.75  # share of the extinction the march towards the cluster sees
REFERENCE_DISTANCE_PC = 2.6  # where the unshadowed light is 1
FIRST_STEP_CELLS = 1.6
STEP_GROWTH = 1.09
MARCH_PC = 2.4


def box_blur(v: torch.Tensor, size: int) -> torch.Tensor:
    pool = lambda a: F.avg_pool3d(a, size, 1, size // 2)
    return pool(pool(v[None, None]))[0, 0]


def cluster_light(grid: Grid, recipe: dict, rho: torch.Tensor) -> torch.Tensor:
    """Light per voxel at half the solve grid's resolution, (z, row, col)."""
    device = rho.device
    cell_pc = COARSE * grid.voxel_pc
    shade = F.avg_pool3d(rho[None, None], 2)[0]
    depth, height, width = shade.shape[1:]
    half_w, half_h = grid.half_image_pc()
    half_z = grid.dims[2] * grid.voxel_pc / 2
    z_mid = grid.z_low_pc + half_z
    axis = lambda a, b, n: torch.linspace(a, b, n, device=device)
    z, y, x = torch.meshgrid(
        axis(z_mid - half_z + cell_pc, z_mid + half_z - cell_pc, depth),
        axis(half_h - cell_pc, -half_h + cell_pc, height),
        axis(-half_w + cell_pc, half_w - cell_pc, width),
        indexing="ij",
    )
    points = torch.stack([x, y, z], -1)
    towards = torch.tensor(recipe["light"]["positionPc"], dtype=torch.float32, device=device) - points
    distance = towards.norm(dim=-1, keepdim=True)
    towards = towards / distance
    half = torch.tensor([half_w, -half_h, half_z], dtype=torch.float32, device=device)
    centre = torch.tensor([0, 0, z_mid], dtype=torch.float32, device=device)
    tau = torch.zeros_like(x)
    step = FIRST_STEP_CELLS * cell_pc
    travelled = step
    while travelled < MARCH_PC:
        where = (points + towards * travelled - centre) / half
        tau += F.grid_sample(shade[None], where[None], align_corners=False)[0, 0] * step
        step *= STEP_GROWTH
        travelled += step
        if device.type == "mps":
            torch.mps.synchronize()
    peak = recipe["dust"]["peakPerPc"]
    return torch.exp(-peak * SHADOW_DEPTH * tau) * (REFERENCE_DISTANCE_PC / distance[..., 0]) ** 2


def gas_feed(rho: torch.Tensor, light: torch.Tensor) -> tuple:
    """Glow of the skin evaporating off lit dust, near (same grid) and far (a quarter of it)."""
    lit = rho * light
    near = box_blur(lit * (rho < 0.7), 9)
    far = box_blur(F.avg_pool3d(lit[None, None], 4)[0, 0], 7)
    return near, F.interpolate(far[None, None], rho.shape, mode="trilinear")[0, 0]
