"""The dust refiner: one x2 step on a log-polar column map, each parent's area-weighted mean kept.

The WGSL twin is src/services/gpu/shaders/milkyWay/dustNet/dustNet.wesl: any change to the
features, the layers, the head or the noise must be made in both, then re-exported.
"""
import json
import math
import os

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
RAW = os.path.join(REPO, "data/raw/galaxy-dust")
TRAINING_SET = os.path.join(HERE, "trainingSet.json")
WEIGHTS = os.path.join(REPO, "public/lut/dustNet.bin")
RMIN = 0.02
SPAN = -math.log(RMIN)
# Ring step over azimuth step of a 192 x 64 guide, the same at every level.
ASPECT = (SPAN / 64) / (2 * math.pi / 192)
PC_MIN = 20.0
CHANNELS = [8, 24, 24, 24, 24, 24, 4]


def pad(x, r):
    """Azimuth wraps, rings clamp."""
    return F.pad(F.pad(x, (r, r, 0, 0), mode="circular"), (0, 0, r, r), mode="replicate")


def pad_flat(x, r):
    """Clamped both ways, for a training crop."""
    return F.pad(x, (r, r, r, r), mode="replicate")


def box(x, k, wrap):
    return F.avg_pool2d((pad if wrap else pad_flat)(x, k // 2), k, 1)


def up2(x, wrap=False):
    padded = (pad if wrap else pad_flat)(x, 1)
    return F.interpolate(padded, scale_factor=2, mode="bilinear", align_corners=False)[..., 2:-2, 2:-2]


def pool_area(fine, rings_fine):
    """Area-weighted mean of each 2 x 2; the outer child row is exp(2 SPAN / rings) larger."""
    e = math.exp(2 * SPAN / rings_fine)
    w = torch.tensor([1.0, e], device=fine.device).repeat(fine.shape[-2] // 2).view(1, 1, -1, 1)
    return F.avg_pool2d(fine * w, 2) / ((1 + e) / 2)


def features(c, pc, wrap):
    """c (B,1,h,w) coarse column; pc (B,1,h,w) size of a fine cell in parsec."""
    mean = box(c, 9, wrap)
    log = torch.log(c + 0.02 * mean + 1e-6)
    x = (log - box(log, 9, wrap)).clamp(-4, 4)
    p = (pad if wrap else pad_flat)(x, 1)
    gx = (p[..., 1:-1, 2:] - p[..., 1:-1, :-2]) / 2
    gy = (p[..., 2:, 1:-1] - p[..., :-2, 1:-1]) / 2 / ASPECT
    a, b, d = box(gx * gx, 5, wrap), box(gx * gy, 5, wrap), box(gy * gy, 5, wrap)
    trace = a + d + 0.02
    scale = (torch.log2(pc.clamp_min(PC_MIN)) - 6) / 3
    return torch.cat([x, (a - d) / trace, 2 * b / trace, scale], 1)


def head(c, y, rings_fine, wrap):
    """y (B,4,h,w) logits -> fine (B,1,2h,2w) whose 2 x 2 area-weighted means equal c."""
    parent = c.repeat_interleave(2, 2).repeat_interleave(2, 3)
    base = up2(c, wrap) + 0.02 * parent + 1e-8
    logits = F.pixel_unshuffle(torch.log(base), 2) + 3 * torch.tanh(y / 3)
    w = F.pixel_shuffle(torch.exp(logits - logits.amax(1, keepdim=True)), 2)
    mean = pool_area(w, rings_fine).repeat_interleave(2, 2).repeat_interleave(2, 3)
    return parent * w / mean


class Refiner(nn.Module):
    def __init__(self):
        super().__init__()
        self.c = nn.ModuleList(nn.Conv2d(i, o, 3) for i, o in zip(CHANNELS[:-1], CHANNELS[1:]))
        with torch.no_grad():
            self.c[-1].weight *= 0.1
            self.c[-1].bias *= 0

    def forward(self, c, pc, noise, rings_fine, wrap=False):
        h = torch.cat([features(c, pc, wrap), noise], 1)
        for i, layer in enumerate(self.c):
            h = layer((pad if wrap else pad_flat)(h, 1))
            if i < len(self.c) - 1:
                h = F.leaky_relu(h, 0.2)
        return head(c, h, rings_fine, wrap)


# ---- weights file: per layer, bias vec4s, then tap (ky, kx) x out group x in group mat4x4 ----
def groups(n):
    return n // 4


def export_weights(net, path=WEIGHTS):
    out = []
    for layer in net.c:
        w = layer.weight.detach().cpu().numpy()  # (out, in, ky, kx)
        o, i = w.shape[:2]
        out.append(layer.bias.detach().cpu().numpy().ravel())
        # WGSL matrices are column-major: (ky, kx, out group, in group, column, row).
        blocks = w.reshape(groups(o), 4, groups(i), 4, 3, 3).transpose(4, 5, 0, 2, 3, 1)
        out.append(blocks.ravel())
    np.concatenate(out).astype("<f4").tofile(path)


def import_weights(path=WEIGHTS):
    net = Refiner()
    data = np.fromfile(path, "<f4")
    at = 0

    def take(shape):
        nonlocal at
        n = int(np.prod(shape))
        part = data[at : at + n].reshape(shape)
        at += n
        return torch.from_numpy(part.copy())

    with torch.no_grad():
        for layer in net.c:
            o, i = layer.weight.shape[:2]
            layer.bias.copy_(take((o,)))
            blocks = take((3, 3, groups(o), groups(i), 4, 4)).numpy()
            layer.weight.copy_(torch.from_numpy(blocks.transpose(2, 5, 3, 4, 0, 1).reshape(o, i, 3, 3).copy()))
    assert at == data.size
    return net.eval()


# ---- coordinate-hashed Gaussian noise, the same integers as the shader ----
def pcg(v):
    v = v * np.uint32(747796405) + np.uint32(2891336453)
    w = ((v >> ((v >> np.uint32(28)) + np.uint32(4))) ^ v) * np.uint32(277803737)
    return (w >> np.uint32(22)) ^ w


def noise(seed, rings_fine, height, width):
    """(1,4,height,width) for the coarse cells of the step that makes `rings_fine` rings."""
    y, x = np.mgrid[0:height, 0:width]
    out = []
    with np.errstate(over="ignore"):
        base = pcg(pcg(np.full(y.shape, seed, np.uint32)) + np.uint32(rings_fine))
        k = pcg(pcg(base + x.astype(np.uint32)) + y.astype(np.uint32))
        for c in range(4):
            a = pcg(k + np.uint32(2 * c))
            b = pcg(k + np.uint32(2 * c + 1))
            u1 = ((a >> np.uint32(8)).astype(np.float32) + 0.5) / 16777216.0
            u2 = (b >> np.uint32(8)).astype(np.float32) / 16777216.0
            out.append(np.sqrt(-2 * np.log(u1)) * np.cos(np.float32(2 * np.pi) * u2))
    return np.stack(out).astype(np.float32)[None]


def radius_of(rows, rings):
    return RMIN * np.exp((np.asarray(rows) + 0.5) / rings * SPAN)


def pc_rows(rings, az, radius_kpc):
    cell = math.sqrt((2 * math.pi / az) * (SPAN / rings))
    return radius_of(np.arange(rings), rings) * radius_kpc * 1000 * cell


@torch.no_grad()
def refine_disc(net, guide, radius_kpc, out_rings=512, seed=1, device="cpu"):
    """guide (rings, az) of the whole disc; returns (out_rings, 3 out_rings)."""
    c = torch.from_numpy(np.ascontiguousarray(guide, np.float32))[None, None].to(device)
    while c.shape[-2] < out_rings:
        h, w = c.shape[-2:]
        pc = torch.from_numpy(pc_rows(2 * h, 2 * w, radius_kpc).astype(np.float32)).to(device)
        pc = pc[::2].view(1, 1, h, 1).expand(1, 1, h, w)
        nz = torch.from_numpy(noise(seed, 2 * h, h, w)).to(device)
        c = net(c, pc, nz, 2 * h, True)
    return c[0, 0].cpu().numpy()


def training_set():
    with open(TRAINING_SET) as handle:
        return json.load(handle)
