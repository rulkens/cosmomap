"""Emission: a lit skin on the dust and ionised gas around it, coloured so that the view from the
Sun is the starless image.

Colour is one value per ray (2D maps). Behind the visible face its lookup drifts sideways with a
noise warp, so depth never shows the picture extruded along the line of sight.
"""
from dataclasses import dataclass

import numpy as np
import torch
import torch.nn.functional as F
from scipy import ndimage as nd

SKIN_FLOOR = 0.10  # skin glow where no cluster light arrives
GAS_DENSITY = 0.035
DRIFT_PC = 0.10
SKY_FLOOR_SHARE = 0.8
FIT_PAD = 0.004
FIT_RATIO = (0.4, 2.5)


@dataclass
class Colours:
    skin: torch.Tensor  # (3, row, col)
    gas: torch.Tensor  # (3, row, col)
    top: torch.Tensor  # (3,) cap on the skin colour


@dataclass
class Target:
    image: torch.Tensor  # (3, row, col), sky floor taken off
    surface: torch.Tensor  # (row, col), 1 where the image shows a surface


def gaussian(maps: torch.Tensor, sigma: float) -> torch.Tensor:
    a = maps.cpu().numpy()
    sigmas = (0,) * (a.ndim - 2) + (sigma, sigma)
    return torch.tensor(nd.gaussian_filter(a, sigmas), device=maps.device)


def target_of(linear: np.ndarray, soft: np.ndarray, fine: int, device) -> Target:
    image = torch.tensor(np.ascontiguousarray(linear), device=device).permute(2, 0, 1)
    surface = torch.tensor(
        nd.gaussian_filter((soft > 0.25).astype(np.float32), 1.0 * fine), device=device
    )
    sky = image.cpu()[:, surface.cpu() < 0.05]
    floor = torch.tensor(np.quantile(sky.numpy(), 0.30, axis=1), dtype=torch.float32, device=device)
    return Target((image - SKY_FLOOR_SHARE * floor[:, None, None]).clamp(min=0), surface)


def sources(rho, n1, light, near, far, envelope) -> tuple:
    """(skin, gas) emission strength before colour, both (z, row, col)."""
    skin = rho * (light + SKIN_FLOOR)
    glow = torch.exp(0.9 * n1) * GAS_DENSITY * (0.3 + light) + 0.9 * near + 1.6 * far
    return skin, glow * (1 - rho.clamp(0, 1)) * envelope


def drift(face_z, z, warp_u, warp_v, half_image_pc) -> tuple:
    """Where each voxel looks up its ray colour, and how far it has gone over to the blurred one."""
    depth, height, width = warp_u.shape
    behind = ((face_z - z[:, None, None] - 0.06) / 0.30).clamp(0, 1)
    x = torch.linspace(-1, 1, width, device=z.device)[None, None]
    y = torch.linspace(-1, 1, height, device=z.device)[None, :, None]
    u = x + behind * warp_u * DRIFT_PC / half_image_pc[0]
    v = y + behind * warp_v * DRIFT_PC / half_image_pc[1]
    return torch.stack([u, v], -1), (behind * 1.6).clamp(max=1)


def blurred_over_surface(colour: torch.Tensor, surface: torch.Tensor, fine: int) -> torch.Tensor:
    return gaussian(colour * surface, 5 * fine) / (gaussian(surface, 5 * fine) + 1e-2)


def spread(colour: torch.Tensor, blurred: torch.Tensor, lookup: tuple) -> torch.Tensor:
    """(3, row, col) ray colour into (3, z, row, col)."""
    where, deep = lookup
    both = torch.cat([colour, blurred])[None].expand(len(where), -1, -1, -1)
    at = F.grid_sample(both, where, align_corners=True, padding_mode="border")
    mixed = at[:, :3] * (1 - deep[:, None]) + at[:, 3:] * deep[:, None]
    return mixed.transpose(0, 1)


def transmittance(extinction: torch.Tensor, above: torch.Tensor = None) -> torch.Tensor:
    """Sun-side transmittance to each voxel's middle; `extinction` is optical depth per slice,
    `above` what lies nearer the Sun than the last slice."""
    tau = torch.flip(torch.cumsum(torch.flip(extinction, [0]), 0), [0])
    if above is not None:
        tau = tau + above
    return torch.exp(-tau + extinction / 2)


def first_colours(target: Target, skin_column: torch.Tensor, gas_column: torch.Tensor) -> Colours:
    """Gas takes the blurred colour of the sky between the surfaces; skin takes the rest."""
    image, surface = target.image, target.surface
    open_sky = 1 - surface
    gas_image = gaussian(open_sky * image, 6) / (gaussian(open_sky, 6) + 1e-3)
    gas = gaussian(gas_image / (gas_column + 0.05 * gas_column.mean()), 2.5)
    over = (image / (gas * gas_column + 1e-4)).min(0).values.clamp(max=1)
    gas = gas * (1 - surface * (1 - 0.45 * over))
    rest = (image - gas * gas_column).clamp(min=0)
    skin = rest / (skin_column + 0.15 * skin_column[surface > 0.5].mean())
    top = torch.tensor(
        np.quantile(skin.cpu()[:, surface.cpu() > 0.5].numpy(), 0.95, axis=1),
        dtype=torch.float32,
        device=skin.device,
    )
    return Colours(skin, gas, top)


def capped(colours: Colours) -> torch.Tensor:
    return torch.minimum(colours.skin, colours.top[:, None, None])


def corrected(colours: Colours, target: Target, projected: torch.Tensor) -> Colours:
    ratio = ((target.image + FIT_PAD) / (projected + FIT_PAD)).clamp(*FIT_RATIO)
    skin = capped(colours) * (1 + target.surface * (ratio - 1))
    return Colours(skin, colours.gas, colours.top)


def fit_error(target: Target, projected: torch.Tensor) -> float:
    """Mean colour error over the surfaces, relative to the image's own brightness."""
    off = (projected - target.image).abs().mean(0) * target.surface
    return float(off.sum() / (target.image.mean(0) * target.surface).sum())
