"""The whole solve on the coarse ray grid: dust, light, gas and the colour fit."""
from dataclasses import dataclass

import torch
import torch.nn.functional as F

import colour
import light
import noise
import output
import shape
from grid import COARSE, Grid, box_to_ray, ray_to_box

N1_SPECTRUM = (11 / 3, 1 / 70)  # slope, lowest frequency in cycles per coarse cell
N2_SPECTRUM = (2.9, 1 / 16)
WARP_SPECTRUM = (11 / 3, 1 / 60)
FIT_ITERATIONS = 4


@dataclass
class Solve:
    depths: torch.Tensor  # (layer, row, col), pc
    n1: torch.Tensor
    n2: torch.Tensor
    warp_u: torch.Tensor
    warp_v: torch.Tensor
    keep: torch.Tensor  # takes out specks of dust
    light: torch.Tensor  # at half the grid's resolution
    near: torch.Tensor
    far: torch.Tensor
    colours: colour.Colours
    target: colour.Target
    volume: torch.Tensor  # (r, g, b, extinction per pc; z, row, col)


def down(a):
    """Block mean of an image to the coarse grid."""
    h, w = a.shape[0] // COARSE, a.shape[1] // COARSE
    return a[: h * COARSE, : w * COARSE].reshape(h, COARSE, w, COARSE, -1).mean((1, 3)).squeeze()


def _noises(recipe: dict, size: tuple, device) -> tuple:
    seed = recipe["dust"]["seed"]
    n1 = noise.power_law(size, *N1_SPECTRUM, seed, device)
    n2 = noise.power_law(size, *N2_SPECTRUM, seed + 1, device)
    warps = []
    for offset in (10, 11):
        field = noise.power_law(size, *WARP_SPECTRUM, seed + offset, device)
        field = light.box_blur(light.box_blur(field, 9), 9)
        warps.append(field / field.std())
    return n1, n2, *warps


def solve(grid: Grid, recipe: dict, linear, warm, device, say) -> Solve:
    linear, warm = down(linear), down(warm)
    depth_count, height, width = size = grid.ray_shape(COARSE)
    cell_pc = COARSE * grid.voxel_pc
    peak = recipe["dust"]["peakPerPc"]
    depths = shape.layer_depths(recipe, (height, width), COARSE)
    maps = shape.surface_maps(linear, warm, depths, recipe, grid.voxel_pc, COARSE, device)
    say("layers inflated")
    n1, n2, warp_u, warp_v = _noises(recipe, size, device)
    z = grid.z_centres(COARSE, device)
    rho = shape.density(maps, z, n1, n2)
    keep = ((light.box_blur(rho, 7) - 0.03) / 0.10).clamp(0, 1)
    rho = rho * keep
    say("density")

    half_light = light.cluster_light(grid, recipe, rho)
    lit = F.interpolate(half_light[None, None], size, mode="trilinear")[0, 0]
    near, far = light.gas_feed(rho, lit)
    x = torch.linspace(-1, 1, width, device=device)[None, None]
    y = torch.linspace(-1, 1, height, device=device)[None, :, None]
    zn = torch.linspace(-1, 1, depth_count, device=device)[:, None, None]
    skin, gas = colour.sources(rho, n1, lit, near, far, shape.frame_envelope(x, y, zn))
    cut = shape.frame_cut(x, y, n1)
    rho, skin = rho * cut, skin * cut
    say("light")

    through = colour.transmittance(peak * rho * cell_pc)
    lookup = colour.drift(maps.face_z, z, warp_u, warp_v, grid.half_image_pc())
    target = colour.target_of(linear, maps.soft, 1, device)
    column = lambda v: (v * through).sum(0) * cell_pc
    colours = colour.first_colours(target, column(skin), column(gas))

    def emission():
        capped = colour.capped(colours)
        blurred = colour.blurred_over_surface(capped, target.surface, 1)
        return colour.spread(capped, blurred, lookup) * skin + gas * colours.gas[:, None]

    # Fit what will be written, not the ray grid: the resampling into the box blurs, and the
    # clip takes light; both are undone here, as far as one colour per ray can.
    def as_written():
        box = ray_to_box(grid, torch.cat([emission(), peak * rho[None]]), COARSE, z)
        top = output.emission_top(box[:3].flatten()[::7].cpu().numpy())
        box[:3] = torch.where(box[:3] < output.zero_below(top), 0, box[:3].clamp(max=top))
        return box_to_ray(grid, box, COARSE)

    for _ in range(FIT_ITERATIONS):
        seen = as_written()
        projected = (seen[:3] * colour.transmittance(seen[3] * cell_pc)).sum(1) * cell_pc
        say(f"fit error {colour.fit_error(target, projected):.3f}")
        colours = colour.corrected(colours, target, projected)

    volume = torch.cat([emission(), (peak * rho)[None]])
    return Solve(
        torch.tensor(depths, device=device), n1, n2, warp_u, warp_v, keep, half_light, near, far,
        colours, target, volume,
    )
