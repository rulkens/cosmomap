"""The nebula bake: a press image and a recipe to four single-channel volumes (r, g, b emission and
extinction). Run by tools/nebulae/bakeNebula.ts; see tools/nebulae/README.md.
"""
import argparse
import hashlib
import json
import sys
import time
from pathlib import Path

# `python -I` leaves the script's folder off the path; the sibling modules live there.
sys.path.insert(0, str(Path(__file__).resolve().parent))

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

import colour
import output
import refine
import viewCheck
from grid import COARSE, Grid, box_to_ray, ray_to_box
from solve import down, solve
from starless import starless_image


def arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--recipe", type=Path, required=True)
    parser.add_argument("--image", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--distance-pc", type=float, required=True)
    parser.add_argument("--finest", type=int, choices=(0, 2), default=2)
    return parser.parse_args()


def run_key(args) -> str:
    """Changes when anything the output depends on does, so old slabs are not reused."""
    digest = hashlib.sha256(f"{args.distance_pc}".encode())
    sources = sorted(Path(__file__).parent.glob("*.py"))
    for path in [args.recipe, args.image, *sources]:
        digest.update(path.read_bytes())
    return digest.hexdigest()


def level_volume(out: Path, factor: int, device) -> torch.Tensor:
    levels = [np.load(output.level_path(out, c, factor)) for c in output.CHANNELS]
    return torch.tensor(np.stack(levels), device=device)


def level_fit_error(grid: Grid, out: Path, level: int, target, device) -> float:
    cell = 2**level
    rays = box_to_ray(grid, level_volume(out, cell, device), cell)
    cell_pc = cell * grid.voxel_pc
    through = colour.transmittance(rays[3] * cell_pc)
    projected = (rays[:3] * through).sum(1) * cell_pc
    pool = lambda a: F.avg_pool2d(a, cell // COARSE)
    at_level = colour.Target(pool(target.image[None])[0], pool(target.surface[None, None])[0, 0])
    return colour.fit_error(at_level, projected)


def main() -> None:
    args = arguments()
    started = time.time()
    say = lambda *a: print(f"{time.time() - started:6.1f}s", *a, flush=True)
    device = torch.device("mps" if torch.backends.mps.is_available() else "cpu")
    recipe = json.loads(args.recipe.read_text())
    grid = Grid.of(recipe, args.distance_pc)
    args.out.mkdir(parents=True, exist_ok=True)
    if args.finest == 0:
        refine.check_free_space(args.out)
    say(f"grid {grid.dims}, voxel {grid.voxel_pc * 1000:.3f} mpc, {device.type}")

    srgb, linear, warm = starless_image(str(args.image), recipe)
    Image.fromarray((srgb * 255).astype(np.uint8)).save(args.out / "starless.png")
    say("starless")
    solved = solve(grid, recipe, linear, warm, device, say)
    if args.finest == 2:
        for channel in output.CHANNELS:  # a level 0 left from an earlier run is stale now
            output.level_path(args.out, channel, 1).unlink(missing_ok=True)
        z = grid.z_centres(COARSE, device)
        box = ray_to_box(grid, solved.volume, COARSE, z).cpu().numpy()
        written = output.write_coarse_levels(args.out, box)
    else:
        written = refine.refine(
            grid, recipe, solved, linear, warm, args.out, run_key(args), device, say
        )
    say("volumes written")

    levels = [0, 2, 3] if args.finest == 0 else [2, 3]
    soft = viewCheck.surface_of(grid, recipe, warm, device)
    target = colour.target_of(down(linear), soft, 1, device)
    fit = {str(n): round(level_fit_error(grid, args.out, n, target, device), 4) for n in levels if n}
    if args.finest == 0:
        fit["0"] = round(written["fitError"], 4)
    say("fit error", fit)

    bake = {
        "gridDims": list(grid.dims),
        "voxelPc": grid.voxel_pc,
        "zLowPc": grid.z_low_pc,
        "emission": {"peaks": written["peaks"][:3], "top": written["top"]},
        "extinction": {"peak": written["peaks"][3], "top": written["extTop"]},
        "levels": levels,
        "fitError": fit,
    }
    (args.out / "bake.json").write_text(json.dumps(bake, indent=2) + "\n")
    viewCheck.write_images(grid, recipe, args.image, args.out, args.finest, device)
    say("done")


if __name__ == "__main__":
    main()
