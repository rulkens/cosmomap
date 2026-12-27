#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "torch"]
# ///
"""Trains the dust refiner on the extracted column maps of trainingSet.json and exports the weights.

Usage: uv run --script tools/galaxy-dust/dustNet/train.py [--iters 7000] [--device mps]
The shipped weights took 7000 steps (about 40 minutes on an M-series GPU shared with other work).
"""
import argparse
import math
import os
import sys
import time

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from model import (  # noqa: E402
    ASPECT, HERE, RAW, RMIN, SPAN, Refiner, box, export_weights, features, pool_area,
    radius_of, training_set, up2,
)

RINGS, AZ = 512, 1536
# Crops per step and their side in fine cells.
BATCH, PATCH = 12, 96


class Data:
    """Area-weighted pyramids of every map, and the crop centres that are covered and resolved."""

    def __init__(self, device):
        self.device = device
        self.items = []
        for row in training_set():
            folder = os.path.join(RAW, row["id"], "derived")
            a = np.fromfile(os.path.join(folder, "column.f32"), "<f4").reshape(RINGS, AZ)
            cov = np.fromfile(os.path.join(folder, "coverage.u8"), np.uint8).reshape(RINGS, AZ) > 0
            a = a / a[cov].mean()
            weight = np.exp(2 * SPAN * np.arange(RINGS) / RINGS)[:, None].astype(np.float32)
            levels = []
            for k in range(4):
                s = 1 << k
                block = lambda v: v.reshape(RINGS // s, s, AZ // s, s).sum((1, 3))
                seen = block(weight * cov)
                col = block(weight * cov * a) / np.maximum(seen, 1e-9)
                full = seen / block(weight * np.ones_like(a))
                levels.append((col.astype(np.float32), (full > 0.9).astype(np.float32)))
            for t in (0, 1, 2):
                self.add(row, levels, t)
        w = np.array([i["weight"] for i in self.items])
        self.p = w / w.sum()
        self.atlas()

    def add(self, row, levels, t):
        src = max(t - 1, 0)
        col, valid = levels[src]
        rings, az = RINGS >> t, AZ >> t
        # Only cells the telescope resolves: finer ones would teach smoothness.
        cell = radius_of(np.arange(rings), rings) * row["radiusArcsec"] * math.sqrt((2 * math.pi / az) * (SPAN / rings))
        ok = (levels[t][1] > 0) & (levels[t][0] > 0) & (cell > 0.2)[:, None]
        density = F.avg_pool2d(torch.from_numpy(ok.astype(np.float32))[None, None], 33, stride=4, padding=16)[0, 0]
        cy, cx = torch.nonzero(density > 0.85, as_tuple=True)
        if len(cy) < 20:
            return
        mask = ok.astype(np.float32)
        if src != t:
            mask = mask.repeat(2, 0).repeat(2, 1)
        half = col.shape[1] // 2
        wrapped = lambda v: np.pad(v, ((0, 0), (half, half)), mode="wrap").astype(np.float32)
        self.items.append(dict(
            t=t, src=src, kpc=row["radiusKpc"], col=wrapped(col), ok=wrapped(mask), pad=half,
            centres=np.stack([cx.numpy() * 4, cy.numpy() * 4], 1), weight=len(cy) ** 0.5,
        ))

    def atlas(self):
        """One device tensor per source level, so a whole batch is one grid_sample."""
        self.atlases = {}
        for src in {i["src"] for i in self.items}:
            rows, parts = 0, []
            for item in self.items:
                if item["src"] == src:
                    item["row0"] = rows
                    parts.append(np.pad(item["col"], ((0, 2), (0, 0)), mode="edge"))
                    rows += item["col"].shape[0] + 2
            self.atlases[src] = torch.from_numpy(np.concatenate(parts))[None, None].to(self.device)

    def batch(self, rng):
        """Fine crops (B,1,P,P), the parsec size of their cells, and the ring count of their level."""
        t = int(rng.choice([0, 1, 2], p=[0.34, 0.33, 0.33]))
        pool = [i for i, item in enumerate(self.items) if item["t"] == t]
        p = self.p[pool] / self.p[pool].sum()
        rings, az = RINGS >> t, AZ >> t
        # Level 0 is native data; the others resample one level finer, supersampled 2x.
        ss = 1 if t == 0 else 2
        atlas = self.atlases[max(t - 1, 0)]
        height, width = atlas.shape[-2:]
        u = (np.arange(ss * PATCH, dtype=np.float32) - (ss * PATCH - 1) / 2) / ss
        grids, parsecs, gammas = [], [], []
        while len(grids) < BATCH:
            item = self.items[pool[rng.choice(len(pool), p=p)]]
            rows = item["col"].shape[0]
            cx, cy = item["centres"][rng.integers(len(item["centres"]))] + rng.integers(-2, 3, 2)
            fx = -1 if rng.random() < 0.5 else 1
            fy = -1 if rng.random() < 0.5 else 1
            if ss == 1:
                offset = np.arange(PATCH, dtype=np.float32) - PATCH // 2
                px = np.broadcast_to(np.clip(cx + fx * offset + item["pad"], 0, width - 1)[None, :], (PATCH, PATCH))
                py = np.broadcast_to(np.clip(cy + fy * offset, 0, rows - 1)[:, None], (PATCH, PATCH))
            else:
                # Rotated and scaled in the disc plane's local frame.
                turn = rng.uniform(0, 2 * math.pi)
                scale = 2 ** rng.uniform(-0.35, 0.35)
                ex = u[None, :] * fx * scale
                ey = u[:, None] * fy * scale * ASPECT
                di = ex * math.cos(turn) - ey * math.sin(turn)
                dj = (ex * math.sin(turn) + ey * math.cos(turn)) / ASPECT
                px = (cx + 0.5 + di) * 2 - 0.5 + item["pad"]
                py = (cy + 0.5 + dj) * 2 - 0.5
            iy = np.clip(np.rint(py[1::6, 1::6]).astype(np.int32), 0, rows - 1)
            ix = np.clip(np.rint(px[1::6, 1::6]).astype(np.int32), 0, width - 1)
            if item["ok"][iy, ix].mean() < 0.95 or (item["col"][iy, ix] <= 0).mean() > 0.03:
                continue
            grid = np.stack([(px + 0.5) / width * 2 - 1, (np.clip(py, 0, rows - 1) + item["row0"] + 0.5) / height * 2 - 1], -1)
            grids.append(grid.astype(np.float32))
            row = py if ss == 1 else py.reshape(PATCH, 2, PATCH, 2).mean((1, 3)) / 2
            radius = RMIN * np.exp((np.clip(row, 0, rings - 1) + 0.5) / rings * SPAN)
            parsecs.append((radius * item["kpc"] * 1000 * math.sqrt((2 * math.pi / az) * (SPAN / rings))).astype(np.float32))
            gammas.append(2 ** rng.uniform(-0.4, 0.4))
        g = torch.from_numpy(np.stack(grids)).to(self.device)
        f = F.grid_sample(atlas, g.view(1, BATCH * ss * PATCH, ss * PATCH, 2), mode="bilinear",
                          padding_mode="border", align_corners=False).view(BATCH, 1, ss * PATCH, ss * PATCH)
        if ss == 2:
            f = F.avg_pool2d(f, 2)
        normalise = lambda v: v / v.mean((2, 3), keepdim=True).clamp_min(1e-6)
        gamma = torch.tensor(gammas, dtype=torch.float32, device=self.device).view(BATCH, 1, 1, 1)
        f = normalise(normalise(f).clamp_min(0) ** gamma)
        return f, torch.from_numpy(np.stack(parsecs))[:, None].to(self.device), rings


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--iters", type=int, default=7000)
    ap.add_argument("--device", default="mps" if torch.backends.mps.is_available() else "cpu")
    args = ap.parse_args()
    torch.manual_seed(1)
    rng = np.random.default_rng(5)
    device = args.device
    net = Refiner().to(device)
    sn = nn.utils.spectral_norm
    critic = nn.Sequential(
        sn(nn.Conv2d(2, 32, 4, 2, 1)), nn.LeakyReLU(0.2), sn(nn.Conv2d(32, 64, 4, 2, 1)), nn.LeakyReLU(0.2),
        sn(nn.Conv2d(64, 96, 4, 2, 1)), nn.LeakyReLU(0.2), sn(nn.Conv2d(96, 1, 3, 1, 1)),
    ).to(device)
    lr = 2e-3
    opt_net = torch.optim.Adam(net.parameters(), lr, betas=(0.5, 0.99))
    opt_critic = torch.optim.Adam(critic.parameters(), 4e-4, betas=(0.5, 0.99))
    data = Data(device)

    # Sliced Wasserstein distance over random 5 x 5 filters: texture statistics, not positions.
    filters = torch.randn(64, 1, 5, 5, generator=torch.Generator().manual_seed(7))
    filters = filters - filters.mean((2, 3), keepdim=True)
    filters = (filters / filters.flatten(1).norm(dim=1).view(-1, 1, 1, 1)).to(device)
    swd = lambda x, y: (F.conv2d(x, filters).flatten(2).sort(-1).values - F.conv2d(y, filters).flatten(2).sort(-1).values).abs().mean()
    pool = lambda t: F.avg_pool2d(t, 2)
    detail = lambda z: z - up2(pool(z))

    def log_contrast(f, c):
        mean = up2(box(c, 9, False)) + 1e-6
        return torch.log((f + 0.05 * mean) / (1.05 * mean))

    def rms(z):
        octaves = [detail(z).pow(2).mean((1, 2, 3)), detail(pool(z)).pow(2).mean((1, 2, 3)), z.var((1, 2, 3))]
        return torch.cat(octaves).add(1e-4).log()

    def statistics(f, r, rings):
        c = pool_area(r, rings)
        zf, zr = log_contrast(f, c), log_contrast(r, c)
        edge = (f.shape[-1] - 64) // 2 if f.shape[-1] > 64 else 4
        cut = lambda t: t[..., edge:-edge, edge:-edge]
        loss = swd(cut(zf), cut(zr)) + 2 * swd(cut(detail(zf)), cut(detail(zr))) + swd(pool(cut(zf)), pool(cut(zr)))
        return loss + 0.15 * (rms(cut(zf)) - rms(cut(zr))).abs().mean(), c

    def critic_input(f, c):
        z = log_contrast(f, c)[..., 16:-16, 16:-16]
        x = up2(features(c, torch.full_like(c, 64.0), False)[:, :1])[..., 16:-16, 16:-16]
        return torch.cat([z, x], 1)

    def generate(c, pc, rings_fine):
        return net(c, pool(pc), torch.randn(len(c), 4, *c.shape[-2:], device=device), rings_fine)

    start = time.time()
    for it in range(args.iters):
        real_fine, pc, rings = data.batch(rng)
        c = pool_area(real_fine, rings)
        if rng.random() < 0.4:
            # Two steps in a row, so the net also reads its own output.
            c2 = pool_area(c, rings // 2)
            mid = generate(c2, pool(pc), rings // 2)
            fake = generate(mid, pc, rings)
            texture = statistics(fake, real_fine, rings)[0] + 0.5 * statistics(mid, c, rings // 2)[0]
            parent = mid
        else:
            fake = generate(c, pc, rings)
            texture = statistics(fake, real_fine, rings)[0]
            parent = c
        # Without this the noise is ignored: two draws must differ about as much as the detail is strong.
        other = generate(parent, pc, rings)
        octaves = lambda t: (detail(log_contrast(t, parent)), detail(pool(log_contrast(t, parent))))
        diversity = sum(
            F.relu(1 - (x - y).abs().mean((1, 2, 3)) / (0.6 * t.abs().mean((1, 2, 3)) + 1e-3)).mean()
            for x, y, t in zip(octaves(fake), octaves(other), octaves(real_fine))
        )
        real = critic_input(real_fine, c)
        made = critic_input(fake, parent)
        critic_loss = F.relu(1 - critic(real)).mean() + F.relu(1 + critic(made.detach())).mean()
        opt_critic.zero_grad()
        critic_loss.backward()
        opt_critic.step()
        critic.requires_grad_(False)
        ramp = min(1, it / 500)
        loss = -critic(made).mean() * 0.5 * ramp + 8 * texture + 0.3 * diversity * ramp
        opt_net.zero_grad()
        loss.backward()
        torch.nn.utils.clip_grad_norm_(net.parameters(), 1.0)
        opt_net.step()
        critic.requires_grad_(True)
        q = it / args.iters
        decay = 1.0 if q < 0.6 else (0.3 if q < 0.85 else 0.1)
        opt_net.param_groups[0]["lr"] = lr * decay
        opt_critic.param_groups[0]["lr"] = 4e-4 * decay
        if it % 250 == 0 or it == args.iters - 1:
            print(it, "swd %.4f critic %.3f diversity %.3f sec %.0f" % (texture.item(), critic_loss.item(), diversity.item(), time.time() - start), flush=True)
            torch.save(net.state_dict(), os.path.join(HERE, "checkpoint.pt"))
    export_weights(net)
    print("exported; now run makeParityFixture.py and probeDustNet.ts")


if __name__ == "__main__":
    main()
