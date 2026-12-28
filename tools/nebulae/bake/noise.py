"""Seeded 3D noise: a power-law field on the coarse grid, and the finer octaves that carry its
slope down to one voxel, made slab by slab with no seam between slabs."""
import math

import torch

from grid import COARSE, enlarge, lerp_planes

FINE_OCTAVE_SPACINGS = (2, 1)  # lattice spacing in fine voxels, coarsest first
# Standard deviation that linear interpolation leaves of unit white noise, by lattice spacing.
INTERPOLATED_STD = {2: 0.494, 1: 1.0}
PLANE_SEED_STRIDE = 100_003


def power_law(shape: tuple, slope: float, lowest: float, seed: int, device) -> torch.Tensor:
    """Unit-std field with power k^-slope above `lowest` cycles per cell."""
    generator = torch.Generator().manual_seed(seed)
    spectrum = torch.fft.rfftn(torch.randn(shape, generator=generator))
    axes = [torch.fft.fftfreq(s) for s in shape[:2]] + [torch.fft.rfftfreq(shape[2])]
    k = torch.sqrt(sum(a**2 for a in torch.meshgrid(*axes, indexing="ij")))
    spectrum *= torch.where(k > lowest, k.clamp(min=1e-6) ** (-slope / 2), torch.zeros(()))
    field = torch.fft.irfftn(spectrum, s=shape)
    return (field / field.std()).to(device)


def fine_amplitudes(slope: float, lowest: float) -> list:
    """Std of each finer octave relative to the coarse field's unit std."""
    octaves = round(math.log2(0.5 / lowest))
    ratio = 2 ** (3 - slope)  # variance of one octave over the one below it
    total = sum(ratio**j for j in range(octaves))
    return [math.sqrt(ratio ** (octaves + m) / total) for m in range(len(FINE_OCTAVE_SPACINGS))]


def _plane(shape: tuple, seed: int, index: int, device) -> torch.Tensor:
    generator = torch.Generator(device=device).manual_seed(seed * PLANE_SEED_STRIDE + index + 1)
    return torch.randn(shape, generator=generator, device=device)


def lattice(k0: int, k1: int, size: tuple, spacing: int, seed: int, device) -> torch.Tensor:
    """Planes k0..k1 of unit-std value noise."""
    height, width = size
    if spacing == 1:
        return torch.stack([_plane(size, seed, k, device) for k in range(k0, k1)])
    first = max((k0 + 0.5) / spacing - 0.5, 0)
    planes = range(int(first), int((k1 - 0.5) / spacing - 0.5) + 2)
    stack = torch.stack(
        [_plane((height // spacing, width // spacing), seed, j, device) for j in planes]
    )
    k = torch.arange(k0, k1, dtype=torch.float32, device=device)
    at = ((k + 0.5) / spacing - 0.5 - planes.start).clamp(min=0)
    low = at.floor().long()
    mixed = torch.lerp(stack[low], stack[low + 1], (at - low)[:, None, None])
    return enlarge(mixed, size) / INTERPOLATED_STD[spacing]


def refined(coarse, slope: float, lowest: float, seed: int, k0: int, k1: int, size: tuple):
    """The coarse field upsampled to planes k0..k1, plus its finer octaves."""
    field = enlarge(lerp_planes(coarse, k0, k1, COARSE), size)
    octaves = zip(FINE_OCTAVE_SPACINGS, fine_amplitudes(slope, lowest))
    for m, (spacing, amplitude) in enumerate(octaves):
        field += amplitude * lattice(k0, k1, size, spacing, seed * 10 + m, coarse.device)
    return field
