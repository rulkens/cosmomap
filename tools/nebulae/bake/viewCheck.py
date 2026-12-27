"""The images a person checks a bake with: the view from the Sun beside the source, the volume from
around, and (with level 0) a close view of the highest pillar at level 0 beside level 2."""
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

import colour
import output
import shape
from grid import COARSE, Grid, box_to_ray
from solve import down

FRONT_HEIGHT = 700
AROUND_DEG = ((0, 0), (35, 8), (-35, 8), (80, 5), (180, 0))  # yaw, pitch
CAMERA_PC = 6.0
FIELD = 0.62  # tan of the full vertical field of view
DEPTH_PC = 3.2  # marched either side of the target
CLOSEUP_PX = 200  # image pixels across the close view


def surface_of(grid: Grid, recipe: dict, warm, device) -> np.ndarray:
    depths = shape.layer_depths(recipe, grid.ray_shape(COARSE)[1:], COARSE)
    linear = np.zeros((*depths.shape[1:], 3), np.float32)
    maps = shape.surface_maps(linear, down(warm), depths, recipe, grid.voxel_pc, COARSE, device)
    return maps.soft


def _srgb(linear: torch.Tensor) -> np.ndarray:
    c = linear.clamp(min=0)
    c = torch.where(c <= 0.0031308, c * 12.92, 1.055 * c.clamp(min=1e-8) ** (1 / 2.4) - 0.055)
    return (c.clamp(0, 1).cpu().numpy() * 255).astype(np.uint8)


def _orbit(volume, centre, half, yaw, pitch, size, distance, field, depth, steps) -> np.ndarray:
    """Perspective march of a (channel, x, y, z) box from `yaw`, `pitch` around its `centre`."""
    device = volume.device
    t = lambda a: torch.tensor(a, device=device, dtype=torch.float32)
    y, p = np.deg2rad(yaw), np.deg2rad(pitch)
    back = np.array([np.sin(y) * np.cos(p), np.sin(p), np.cos(y) * np.cos(p)])
    right = np.array([np.cos(y), 0, -np.sin(y)])
    up = np.cross(back, right)
    width, height = size
    sx = torch.linspace(-1, 1, width, device=device) * field / 2 * width / height
    sy = torch.linspace(1, -1, height, device=device) * field / 2
    ray = -t(back) + sx[None, :, None] * t(right) + sy[:, None, None] * t(up)
    ray = ray / ray.norm(dim=-1, keepdim=True)
    eye = t(np.array(centre) + back * distance)
    near, far = max(0.05, distance - depth), distance + depth
    ds = (far - near) / steps
    light = torch.zeros(height, width, 3, device=device)
    through = torch.ones(height, width, 1, device=device)
    cube = volume.permute(0, 3, 2, 1)[None]
    for i in range(steps):
        at = (eye + ray * (near + (i + 0.5) * ds) - t(centre)) / t(half)
        s = F.grid_sample(cube, at[None, None], align_corners=False)[0, :, 0].permute(1, 2, 0)
        emission, extinction = s[..., :3], s[..., 3:]
        absorbed = 1 - torch.exp(-extinction * ds)
        step = torch.where(extinction > 1e-4, absorbed / extinction.clamp(min=1e-4), ds)
        light += emission * through * step
        through *= 1 - absorbed
        if device.type == "mps" and i % 20 == 0:
            torch.mps.synchronize()
    return _srgb(light)


def _level(out: Path, factor: int, device) -> torch.Tensor:
    levels = [np.load(output.level_path(out, c, factor)) for c in output.CHANNELS]
    return torch.tensor(np.stack(levels), device=device)


def _box(grid: Grid) -> tuple:
    """Centre and half extent of the whole box, pc."""
    half = [n * grid.voxel_pc / 2 for n in grid.dims]
    return [0.0, 0.0, grid.z_low_pc + half[2]], half


def _front(grid: Grid, image: Path, volume, device) -> Image.Image:
    rays = box_to_ray(grid, volume, COARSE)
    cell_pc = COARSE * grid.voxel_pc
    through = colour.transmittance(rays[3] * cell_pc)
    seen = (rays[:3] * through).sum(1).permute(1, 2, 0) * cell_pc
    width = round(FRONT_HEIGHT * grid.image_w / grid.image_h)
    Image.MAX_IMAGE_PIXELS = None
    source = Image.open(image).convert("RGB").resize((width, FRONT_HEIGHT), Image.LANCZOS)
    baked = Image.fromarray(_srgb(seen)).resize((width, FRONT_HEIGHT), Image.BICUBIC)
    both = Image.new("RGB", (width * 2, FRONT_HEIGHT))
    both.paste(source, (0, 0))
    both.paste(baked, (width, 0))
    return both


def _closeup(grid: Grid, recipe: dict, out: Path, device) -> Image.Image:
    """The recipe's highest depth point, cut out of level 0 and of level 2, from a side angle."""
    px, py, pz = min((p for l in recipe["layers"] for p in l["points"]), key=lambda p: p[1])
    nx, ny, nz = grid.dims
    centre_vox = (
        px + (nx - grid.image_w) // 2,
        ny - (py + (ny - grid.image_h) // 2),
        round((pz - grid.z_low_pc) / grid.voxel_pc),
    )
    low = [int(c - CLOSEUP_PX / 2) // 8 * 8 for c in centre_vox]
    low = [max(0, min(lo, n - CLOSEUP_PX)) for lo, n in zip(low, (nx, ny, nz))]
    half = [CLOSEUP_PX * grid.voxel_pc / 2] * 3
    centre = [
        (low[0] + CLOSEUP_PX / 2 - nx / 2) * grid.voxel_pc,
        (low[1] + CLOSEUP_PX / 2 - ny / 2) * grid.voxel_pc,
        grid.z_low_pc + (low[2] + CLOSEUP_PX / 2) * grid.voxel_pc,
    ]
    views = []
    for factor in (4, 1):
        cut = tuple(slice(lo // factor, (lo + CLOSEUP_PX) // factor) for lo in low)
        crop = np.stack(
            [np.load(output.level_path(out, c, factor), mmap_mode="r")[cut] for c in output.CHANNELS]
        )
        volume = torch.tensor(crop, device=device)
        views.append(
            _orbit(volume, centre, half, 25, 10, (600, 600), 3.0, 0.18, 0.5, 700)
        )
    return Image.fromarray(np.concatenate(views, 1))


def write_images(grid: Grid, recipe: dict, image: Path, out: Path, finest: int, device) -> None:
    volume = _level(out, COARSE, device)
    _front(grid, image, volume, device).save(out / "front.png")
    centre, half = _box(grid)
    views = [
        _orbit(volume, centre, half, yaw, pitch, (420, 700), CAMERA_PC, FIELD, DEPTH_PC, 520)
        for yaw, pitch in AROUND_DEG
    ]
    Image.fromarray(np.concatenate(views, 1)).save(out / "views.png")
    if finest == 0:
        _closeup(grid, recipe, out, device).save(out / "closeup.png")
