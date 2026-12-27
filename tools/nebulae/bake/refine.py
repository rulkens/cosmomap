"""Level 0: the coarse solve's functions again at one voxel per image pixel, in z-slabs near to far.

Two colour-fit passes, one write pass to half-precision slab files, then one assembly per channel
into the x-slowest level-0 file (a z-slab written straight into it would dirty every page of it).
Every step leaves a file behind, so an interrupted run goes on where it stopped.
"""
import json
import shutil
import time
from pathlib import Path

import numpy as np
import torch

import colour
import noise
import output
import shape
import solve as coarse_solve
from grid import COARSE, Grid, block_mean, enlarge, lerp_planes, ray_to_box

SLAB = 8  # voxel planes per GPU batch: well under a second each
FIT_PASSES = 2
SAMPLE_STRIDE = 97  # every n-th emission value goes into the percentile
NEEDED_FREE_BYTES = 40e9
ASSEMBLY_ROWS = 32  # x rows per block; a multiple of 8, so d4 and d8 blocks stay whole


def _atomic_save(path: Path, save) -> None:
    part = path.with_name(f"part-{path.name}")
    save(part)
    part.replace(path)


class Level0:
    def __init__(self, grid: Grid, recipe: dict, solved, linear, warm, device, say):
        self.grid, self.solved, self.device, self.say = grid, solved, device, say
        self.peak = recipe["dust"]["peakPerPc"]
        self.seed = recipe["dust"]["seed"]
        self.size = (grid.image_h, grid.image_w)
        depths = enlarge(solved.depths, self.size).cpu().numpy()
        self.maps = shape.surface_maps(linear, warm, depths, recipe, grid.voxel_pc, 1, device)
        self.target = colour.target_of(linear, self.maps.soft, COARSE, device)
        self.x = torch.linspace(-1, 1, grid.image_w, device=device)[None, None]
        self.y = torch.linspace(-1, 1, grid.image_h, device=device)[None, :, None]
        coarse = solved.colours
        self.colours = colour.Colours(
            enlarge(coarse.skin, self.size), enlarge(coarse.gas, self.size), coarse.top
        )
        self.planes = [(max(k - SLAB, 0), k) for k in range(grid.dims[2], 0, -SLAB)]

    def _upsampled(self, field, k0: int, k1: int, cells: int = COARSE):
        return enlarge(lerp_planes(field, k0, k1, cells), self.size)

    def slab(self, k0: int, k1: int) -> tuple:
        """(dust, skin, gas, colour lookup) of voxel planes k0..k1 on the rays."""
        s, grid = self.solved, self.grid
        z = grid.z_centres(1, self.device, k0, k1)
        n1 = noise.refined(s.n1, *coarse_solve.N1_SPECTRUM, self.seed, k0, k1, self.size)
        n2 = noise.refined(s.n2, *coarse_solve.N2_SPECTRUM, self.seed + 1, k0, k1, self.size)
        rho = shape.density(self.maps, z, n1, n2) * self._upsampled(s.keep, k0, k1)
        lit = self._upsampled(s.light, k0, k1, COARSE * 2)
        near, far = self._upsampled(s.near, k0, k1), self._upsampled(s.far, k0, k1)
        zn = ((z - grid.z_low_pc) / (grid.dims[2] * grid.voxel_pc) * 2 - 1)[:, None, None]
        envelope = shape.frame_envelope(self.x, self.y, zn)
        skin, gas = colour.sources(rho, n1, lit, near, far, envelope)
        cut = shape.frame_cut(self.x, self.y, n1)
        warp_u, warp_v = self._upsampled(s.warp_u, k0, k1), self._upsampled(s.warp_v, k0, k1)
        lookup = colour.drift(self.maps.face_z, z, warp_u, warp_v, grid.half_image_pc())
        return rho * cut, skin * cut, gas, lookup

    def march(self, k0: int, k1: int, blurred, tau, projected) -> tuple:
        """One slab of the view from the Sun: adds to `tau` and `projected` in place."""
        rho, skin, gas, lookup = self.slab(k0, k1)
        voxel = self.grid.voxel_pc
        extinction = self.peak * rho * voxel
        through = colour.transmittance(extinction, tau)
        capped = colour.capped(self.colours)
        emission = colour.spread(capped, blurred, lookup) * skin + gas * self.colours.gas[:, None]
        projected += (emission * through).sum(1) * voxel
        tau += extinction.sum(0)
        return emission, self.peak * rho

    def blurred(self):
        capped = colour.capped(self.colours)
        return colour.blurred_over_surface(capped, self.target.surface, COARSE)

    def _empty(self, channels: int):
        return torch.zeros((channels, *self.size) if channels else self.size, device=self.device)

    def _progress(self, what: str, done: int, started: float) -> None:
        rest = (time.time() - started) / done * (len(self.planes) - done)
        self.say(f"{what}: slab {done}/{len(self.planes)}, {rest / 60:.1f} min left")

    def fit(self, store: Path) -> None:
        saved = store / "colours.npz"
        if saved.exists():
            skin = np.load(saved)["skin"]
            self.colours.skin = torch.tensor(skin, device=self.device)
            return
        for p in range(FIT_PASSES):
            blurred, tau, projected = self.blurred(), self._empty(0), self._empty(3)
            started = time.time()
            for done, (k0, k1) in enumerate(self.planes, 1):
                self.march(k0, k1, blurred, tau, projected)
                if self.device.type == "mps":
                    torch.mps.synchronize()
                if done % 27 == 0:
                    self._progress(f"fit pass {p + 1}", done, started)
            self.say(f"fit error at level 0 {colour.fit_error(self.target, projected):.3f}")
            self.colours = colour.corrected(self.colours, self.target, projected)
        _atomic_save(saved, lambda f: np.savez(f, skin=self.colours.skin.cpu().numpy()))

    def write(self, store: Path) -> float:
        """Box-space slab files per channel; also the view from the Sun and the largest dust."""
        progress = store / "progress.npz"
        tau, projected, done, ext_peak = self._empty(0), self._empty(3), 0, 0.0
        if progress.exists():
            saved = np.load(progress)
            tau = torch.tensor(saved["tau"], device=self.device)
            projected = torch.tensor(saved["projected"], device=self.device)
            done, ext_peak = int(saved["done"]), float(saved["ext_peak"])
        blurred, started, first = self.blurred(), time.time(), done
        for i in range(done, len(self.planes)):
            k0, k1 = self.planes[i]
            emission, extinction = self.march(k0, k1, blurred, tau, projected)
            sample = emission.flatten()[::SAMPLE_STRIDE]
            rays = torch.cat([emission, extinction[None]])
            box = ray_to_box(self.grid, rays, 1, self.grid.z_centres(1, self.device, k0, k1))
            box = box.cpu().numpy()
            for c, name in enumerate(output.CHANNELS):
                np.save(store / f"{name}_{k0:05d}.npy", box[c].astype(np.float16))
            np.save(store / f"sample_{k0:05d}.npy", sample.cpu().numpy())
            ext_peak = max(ext_peak, float(box[3].max()))
            _atomic_save(
                progress,
                lambda f: np.savez(
                    f, tau=tau.cpu().numpy(), projected=projected.cpu().numpy(), done=i + 1,
                    ext_peak=ext_peak,
                ),
            )
            if (i + 1) % 27 == 0:
                done_here = i + 1 - first
                rest = (time.time() - started) / done_here * (len(self.planes) - i - 1)
                self.say(f"write: slab {i + 1}/{len(self.planes)}, {rest / 60:.1f} min left")
        return colour.fit_error(self.target, projected)


def _assemble(grid: Grid, out: Path, store: Path, name: str, top: float) -> float:
    """Slab files to `<name>_d{1,4,8}.npy`; returns the channel's peak."""
    nx, ny, nz = grid.dims
    part = out / f"{name}_d1.part.npy"
    level0 = np.lib.format.open_memmap(part, "w+", np.float32, grid.dims)
    coarse = {f: np.zeros((nx // f, ny // f, nz // f), np.float32) for f in (4, 8)}
    slabs = sorted(store.glob(f"{name}_*.npy"))
    files = [(int(p.stem.split("_")[1]), np.load(p, mmap_mode="r")) for p in slabs]
    peak = 0.0
    for x0 in range(0, nx, ASSEMBLY_ROWS):
        block = np.empty((ASSEMBLY_ROWS, ny, nz), np.float32)
        for k0, slab in files:
            block[:, :, k0 : k0 + slab.shape[2]] = slab[x0 : x0 + ASSEMBLY_ROWS]
        output.coded(block, top)
        peak = max(peak, float(block.max()))
        level0[x0 : x0 + ASSEMBLY_ROWS] = block
        for f, mean in coarse.items():
            mean[x0 // f : (x0 + ASSEMBLY_ROWS) // f] = block_mean(block, f)
    level0.flush()
    del level0, files
    for f, mean in coarse.items():
        output.save_level(out, name, f, mean)
    part.replace(output.level_path(out, name, 1))
    return peak


def drop_other_runs(out: Path, key: str) -> None:
    """Makes `slabs/` this run's: what another recipe, image or version of the bake left is deleted,
    its level 0 too, so the space check counts only files this run goes on from."""
    store = out / "slabs"
    state_path = store / "state.json"
    if state_path.exists() and json.loads(state_path.read_text())["key"] == key:
        return
    shutil.rmtree(store, ignore_errors=True)
    for name in output.CHANNELS:
        output.level_path(out, name, 1).unlink(missing_ok=True)
    store.mkdir(parents=True)
    _atomic_save(state_path, lambda f: f.write_text(json.dumps({"key": key, "peaks": {}})))


def refine(grid, recipe, solved, linear, warm, out: Path, device, say) -> dict:
    store = out / "slabs"
    state_path = store / "state.json"
    state = json.loads(state_path.read_text())
    save_state = lambda: _atomic_save(state_path, lambda f: f.write_text(json.dumps(state)))

    if "top" not in state:
        level0 = Level0(grid, recipe, solved, linear, warm, device, say)
        level0.fit(store)
        state["fit0"] = level0.write(store)
        samples = np.concatenate([np.load(p) for p in sorted(store.glob("sample_*.npy"))])
        state["top"] = output.emission_top(samples)
        state["extTop"] = float(np.load(store / "progress.npz")["ext_peak"])
        save_state()
        del level0
    for name in output.CHANNELS:
        if name not in state["peaks"]:
            top = state["extTop"] if name == "ext" else state["top"]
            state["peaks"][name] = _assemble(grid, out, store, name, top)
            save_state()  # before the slabs go: a rerun would assemble the gap they leave
            for p in store.glob(f"{name}_*.npy"):
                p.unlink()
            say(f"assembled {name}")
    shutil.rmtree(store)  # it only resumes an interrupted run; left behind, it would skip the next
    peaks = [state["peaks"][name] for name in output.CHANNELS]
    return {
        "peaks": peaks,
        "top": state["top"],
        "extTop": state["extTop"],
        "fitError": state["fit0"],
    }


def check_free_space(out: Path) -> None:
    reusable = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    free = shutil.disk_usage(out).free + reusable
    if free < NEEDED_FREE_BYTES:
        raise SystemExit(
            f"bake: --finest 0 needs {NEEDED_FREE_BYTES / 1e9:.0f} GB free, "
            f"{free / 1e9:.1f} GB is"
        )
