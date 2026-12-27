#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""Repeat meter: does a galaxy picture show a noise pattern that returns, and where?

  repeatMeter.py 'workbench-url' [--sheet out.png]
  repeatMeter.py screenshot.png [--link workbench-url-or-file] [--sheet out.png]

Exit code 0 = no repeat, 2 = a repeat, 1 = it could not look. README.md, "Repeat meter".
With a link, windows are cut from the disc plane (y = 0), so a period holds across a grazing view.
Two tests, each on band-passed, contrast-levelled windows, the worst window reported:
lattice = a sharp autocorrelation peak; copies = a distinctive patch found again nearby.
"""

import argparse
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import numpy as np
from PIL import Image, ImageDraw
from scipy.fft import irfft2, next_fast_len, rfft2
from scipy.ndimage import affine_transform, gaussian_filter, map_coordinates, maximum_filter, uniform_filter

Image.MAX_IMAGE_PIXELS = None

# Alarm limits, set just above the largest score of the null pictures: 9 Hubble galaxies (lattice 11.0,
# copies 5), 3 renders of dust alone (11.2, 0), 9 phase-randomised copies and 6 lognormal fields (4.5, 0).
LATTICE_LIMIT = 12.0  # sigma
COPY_LIMIT = 14.0  # sum over a patch's copies of (sigma - 5)
# A peak that is significant only because the window is large is not a repeat anyone sees.
MIN_CORRELATION = 0.2
# A repeat happens in many places. Two bright stars in a flat window also make a sharp peak, so half the
# correlation has to survive without the three spots that give most of it.
SPOTS, SPOT = 3, 32  # count, side in texels

PARSEC = 0.0006  # model units, as starStatistics.wesl
FOV = np.radians(45)  # CAMERA_FOV of the workbench
PANEL_CSS = 340  # REFERENCE_INSET_PX: the sidebar, which also shifts the lens (lensShift.ts)

# (window side in texels, texel size in coarsest screen pixels, band-pass sigmas in texels)
LEVELS = [
    (256, 1, [(1, 4), (2, 8)]),
    (1024, 1, [(1, 4)]),
    (512, 1, [(1, 4), (3, 12)]),
    (512, 2, [(1.5, 6), (4, 16)]),
    (512, 4, [(1.5, 6)]),
]
# (patch side, texel size, band) of the copy test
COPY_LEVELS = [(64, 1, (1.5, 6)), (64, 3, (1.5, 6))]


class Camera:
    """The workbench's orbit camera: orbitEye, lookAt with y up, and the lens shift."""

    def __init__(self, link, width, height):
        query = parse_qs(urlsplit(link.strip()).query)
        az, el, dist, *target = [float(v) for v in query["view"][0].split(",")]
        css_width = float(query.get("size", [f"{width / 2}x"])[0].split("x")[0])
        self.dpr = width / css_width
        target = np.array(target or [0, 0, 0], float)
        self.eye = target + dist * np.array([np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)])
        self.fwd = (target - self.eye) / np.linalg.norm(target - self.eye)
        self.right = np.cross(self.fwd, [0, 1, 0])
        self.right /= np.linalg.norm(self.right)
        self.up = np.cross(self.right, self.fwd)
        self.w, self.h = width, height
        self.tan = np.tan(FOV / 2)
        self.shift = PANEL_CSS / css_width

    def plane(self, u, v):
        """Where pixel (u, v) meets the disc plane, or None for sky."""
        x = (2 * (u + 0.5) / self.w - 1 + self.shift) * self.tan * self.w / self.h
        y = (1 - 2 * (v + 0.5) / self.h) * self.tan
        ray = self.fwd + x * self.right + y * self.up
        t = -self.eye[1] / ray[1] if ray[1] != 0 else -1
        return self.eye + t * ray if t > 0 else None

    def pixel(self, points):
        d = points - self.eye
        depth = d @ self.fwd
        depth = np.where(depth > 1e-6, depth, np.nan)
        x = d @ self.right / (depth * self.tan * self.w / self.h) - self.shift
        y = d @ self.up / (depth * self.tan)
        return (x + 1) / 2 * self.w - 0.5, (1 - y) / 2 * self.h - 0.5


class Frame:
    """Maps a window's texel offsets (x, y) from its centre to screen pixels."""

    def __init__(self, camera, u, v, scale):
        self.camera, self.u, self.v, self.scale = camera, u, v, scale
        self.ok, self.pc, self.fine = True, None, 1.0
        if camera is None:
            return
        points = [camera.plane(u, v), camera.plane(u + 1, v), camera.plane(u, v + 1)]
        if any(p is None for p in points):
            self.ok = False
            return
        self.origin, du, dv = points[0], points[1] - points[0], points[2] - points[0]
        _, s, _ = np.linalg.svd(np.stack([du, dv])[:, [0, 2]])
        # The coarse pixel footprint: a texel never invents detail along either axis.
        step = s[0] * scale
        self.fine = s[0] / s[1]
        flat = np.array([camera.right[0], 0, camera.right[2]])
        flat /= np.linalg.norm(flat)
        self.ex = flat * step
        self.ey = np.array([-flat[2], 0, flat[0]]) * step
        self.pc = step / PARSEC

    def screen(self, x, y):
        if self.camera is None:
            return self.u + x * self.scale, self.v + y * self.scale
        return self.camera.pixel(self.origin + x[..., None] * self.ex + y[..., None] * self.ey)

    def cut(self, image, mask, side):
        k = min(2, int(np.ceil(self.fine - 0.6)))
        offsets = (np.arange(k) + 0.5) / k - 0.5
        total = 0
        for oy in offsets:
            for ox in offsets:
                y, x = np.mgrid[0:side, 0:side] - side / 2
                u, v = self.screen(x + ox, y + oy)
                at = np.nan_to_num(np.stack([v, u]), nan=-1e6)
                total += map_coordinates(image, at, order=1, cval=0)
                if ox == offsets[0] and oy == offsets[0]:
                    inside = map_coordinates(mask, at, order=0, cval=0)
        return total / k**2, inside


def luminance(path):
    image = np.asarray(Image.open(path).convert("RGB"), np.float32)
    return image @ np.array([0.299, 0.587, 0.114], np.float32) / 255


def shoot(link):
    """The link drawn by this checkout's workbench, canvas alone, at the link's window size."""
    root = Path(__file__).resolve().parents[3]
    run = subprocess.run(["npm", "run", "-s", "galaxy-renderer:shot", "--", link], cwd=root, capture_output=True, text=True)
    result = json.loads((run.stdout.strip().splitlines() or ["{}"])[-1])
    # A preset that does not load still draws a galaxy, the wrong one.
    if not result.get("path") or result.get("errors"):
        sys.exit(f"could not shoot the link: {result.get('errors') or result.get('error') or run.stderr}")
    return result["path"]


def panel_mask(shape, camera):
    """Where the picture is rendered sky: not the workbench's sidebar, title or play button."""
    mask = np.ones(shape, np.float32)
    if camera is None:
        return mask
    d = camera.dpr
    mask[:, int(shape[1] - (PANEL_CSS + 2) * d) :] = 0  # 2 more: the panel's border line
    mask[: int(120 * d), : int(800 * d)] = 0  # title and HUD pills, as wide as the galaxy's name
    mask[: int(60 * d), int(shape[1] / 2 - 30 * d) : int(shape[1] / 2 + 30 * d)] = 0
    return mask


def blur(a, sigma):
    """A Gaussian blur; wide ones as three box blurs, which cost the same at any width."""
    if sigma < 3:
        return gaussian_filter(a, sigma)
    side = int(np.sqrt(4 * sigma**2 + 1)) | 1
    for _ in range(3):
        a = uniform_filter(a, side, mode="reflect")
    return a


def band_pass(tile, inside, lo, hi):
    """Band-pass, then level the local contrast, so arms and lanes weigh like their neighbourhood."""
    light = tile * inside
    base = blur(light, hi) / (blur(inside, hi) + 1e-6)
    fine = blur(light, lo) / (blur(inside, lo) + 1e-6)
    band = (fine - base) * inside
    power = np.maximum(blur(band**2, 3 * hi), 0) / (blur(inside, 3 * hi) + 1e-6)
    # In display values, so noise too faint to see (about 5 grey levels) is not levelled up into signal.
    band /= np.sqrt(power + 0.02**2)
    # Soft clip: two stray bright points must not make a period.
    return 2.5 * np.tanh(band / 2.5)


def windows(shape, camera, mask, side, scale):
    height, width = shape
    step = side * scale / 2
    across = max(1, int(np.ceil((width - side * scale) / step)) + 1)
    down = max(1, int(np.ceil((height - side * scale) / step)) + 1)
    for j in range(down):
        for i in range(across):
            u = width / 2 if across == 1 else side * scale / 2 + i * (width - side * scale) / (across - 1)
            v = height / 2 if down == 1 else side * scale / 2 + j * (height - side * scale) / (down - 1)
            frame = Frame(camera, u, v, scale)
            if frame.ok:
                yield frame


def correlate(a, b, size):
    return irfft2(rfft2(a, size) * np.conj(rfft2(b, size)), size)


def autocorrelation(band, weight):
    size = [next_fast_len(2 * n, True) for n in band.shape]
    band = band - (band * weight).sum() / weight.sum()
    weighted = band * weight
    norm = correlate(weight, weight, size)
    spread = correlate(weight**2, weight**2, size)
    enough = norm > 0.15 * norm[0, 0]
    # Each lag is normalised by the power of the two parts that overlap there, so |r| <= 1.
    here = correlate(band * weighted, weight, size)
    there = correlate(weight, band * weighted, size)
    r = np.where(enough, correlate(weighted, weighted, size) / np.sqrt(np.maximum(here * there, 1e-12)), 0)
    r = np.clip(r, -1, 1)
    # Variance of r at each lag for a Gaussian field of the same spectrum (Bartlett).
    extra = np.where(enough, np.clip(spread, 0, None) / np.maximum(norm, 1e-9) ** 2, 0)
    return np.fft.fftshift(r), np.fft.fftshift(extra), np.fft.fftshift(enough)


def spread_out(band, weight, dx, dy):
    """The share of the correlation at this lag that is left without its strongest spots."""
    band = band - (band * weight).sum() / weight.sum()
    rows, cols = band.shape
    here = (slice(max(0, -dy), rows - max(0, dy)), slice(max(0, -dx), cols - max(0, dx)))
    there = (slice(max(0, dy), rows - max(0, -dy)), slice(max(0, dx), cols - max(0, -dx)))
    product = band[here] * band[there] * weight[here] * weight[there]
    whole = product.sum()
    for _ in range(SPOTS):
        y, x = np.unravel_index(np.argmax(uniform_filter(product, SPOT // 4, mode="constant")), product.shape)
        product[max(0, y - SPOT // 2) : y + SPOT // 2, max(0, x - SPOT // 2) : x + SPOT // 2] = 0
    return product.sum() / whole if whole > 0 else 0


def lattice_peaks(band, weight, lo, hi):
    """Sharp peaks of the autocorrelation as (sigma, dx, dy, correlation), strongest first."""
    r, extra, enough = autocorrelation(band, weight)
    cy, cx = r.shape[0] // 2, r.shape[1] // 2
    reach = band.shape[0] // 2
    crop = (slice(cy - reach, cy + reach + 1), slice(cx - reach, cx + reach + 1))
    near = r[cy - 3 * hi.__ceil__() : cy + 3 * hi.__ceil__() + 1, cx - 3 * hi.__ceil__() : cx + 3 * hi.__ceil__() + 1]
    variance = (near**2).sum() * extra[crop]
    r, enough = r[crop], enough[crop]
    y, x = np.mgrid[-reach : reach + 1, -reach : reach + 1]
    radius = np.hypot(x, y)
    usable = enough & (radius > max(5 * hi, 24)) & (radius < reach) & ((y > 0) | ((y == 0) & (x > 0)))
    top = (r == maximum_filter(r, int(4 * lo) | 1)) & usable
    ys, xs = np.nonzero(top)
    if not len(ys):
        return []
    # A repeat is a point: it must rise above the second highest sample of a ring round it,
    # which a ridge (streaks, lanes, a diffraction spike) does not: it crosses the ring twice.
    angle = np.arange(20) * 2 * np.pi / 20
    ring = 1.5 * (lo + hi)
    around = map_coordinates(r, [ys[:, None] + ring * np.sin(angle), xs[:, None] + ring * np.cos(angle)], order=1, mode="nearest")
    rise = r[ys, xs] - np.sort(around, axis=1)[:, -2]
    background = (r - blur(r, hi))[usable]
    floor = 1.4826 * np.median(np.abs(background))
    sigma = rise / np.sqrt(np.maximum(variance[ys, xs], floor**2) + 1e-12)
    order = np.argsort(-sigma)[:12]
    peaks = [(float(sigma[i]), int(xs[i] - reach), int(ys[i] - reach), float(r[ys[i], xs[i]])) for i in order if sigma[i] > 0]
    return [p for p in peaks if spread_out(band, weight, p[1], p[2]) >= 0.5]


def with_support(peaks):
    """A period backed by its double or by a second axis counts for more than a lone peak."""

    def found(x, y):
        best = 0.0
        for s, px, py, _ in peaks:
            for sign in (1, -1):
                if np.hypot(sign * px - x, sign * py - y) < 0.08 * np.hypot(x, y) + 3:
                    best = max(best, s)
        return best

    best = (0.0, 0, 0, 0, 0.0)
    for s, x, y, r in peaks:
        if r < MIN_CORRELATION:
            continue
        backing = [found(2 * x, 2 * y)]
        for s2, x2, y2, _ in peaks:
            if abs(x * y2 - y * x2) > 0.35 * np.hypot(x, y) * np.hypot(x2, y2) and s2 >= 3:
                backing.append(min(s2, found(x + x2, y + y2), found(x - x2, y - y2) or s2))
        second = max(backing)
        score = max(s, (s + second) / np.sqrt(2)) if second >= 3 else s
        if score > best[0]:
            best = (score, x, y, sum(b >= 3 for b in backing), r)
    return best


def cut_lit(image, mask, frame, side):
    """The window's texels, and where they are picture that is not plain black."""
    tile, inside = frame.cut(image, mask, side)
    return tile, inside * (blur(tile, 8) > 0.03)


def lattice_window(image, mask, frame, side, bands):
    tile, lit = cut_lit(image, mask, frame, side)
    worst = {"score": 0.0}
    if lit.mean() < 0.12:
        return worst
    taper = np.outer(np.hanning(side), np.hanning(side)) ** 0.25
    weight = blur(lit, 4) * lit * taper
    for lo, hi in bands:
        score, x, y, support, r = with_support(lattice_peaks(band_pass(tile, lit, lo, hi), weight, lo, hi))
        if score > worst["score"]:
            worst = {"score": score, "lag": (x, y), "frame": frame, "side": side, "support": support, "correlation": r}
    return worst


def patch_variants(band, cy, cx, side):
    """The patch, and the same spot turned by 12 degrees either way, slightly larger or smaller."""
    for turn, zoom in [(0, 1), (-12, 1.07), (12, 0.93)]:
        a = np.radians(turn)
        m = np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) / zoom
        centre = np.array([cy, cx])
        offset = centre - m @ np.full(2, (side - 1) / 2)
        yield affine_transform(band, m, offset=offset, output_shape=(side, side), order=1)


def slides_onto_itself(patch):
    """Whether a patch still matches itself an eighth of its side away: a spike or a streak, whose
    "copies" are just more of the same line."""
    n = patch.shape[0]
    spectrum = rfft2(patch - patch.mean(), (2 * n, 2 * n))
    c = irfft2(spectrum * np.conj(spectrum), (2 * n, 2 * n))
    angle = np.arange(24) * 2 * np.pi / 24
    ring = np.rint(n / 5 * np.stack([np.sin(angle), np.cos(angle)])).astype(int) % (2 * n)
    return c[ring[0], ring[1]].max() > 0.3 * c[0, 0]


def copies_in(band, lit, patch, count):
    """The near-copies of each of the window's strongest patches: (score, at, copies)."""
    half = patch // 2
    energy = gaussian_filter(band**2, patch / 5) * (gaussian_filter(lit, half) > 0.9)
    peaks = np.argwhere((energy == maximum_filter(energy, half)) & (energy > 0))
    peaks = [p for p in peaks if np.all(p >= half + 6) and np.all(p < np.array(band.shape) - half - 6)]
    peaks = sorted(peaks, key=lambda p: -energy[tuple(p)])[:count]
    size = [next_fast_len(n + patch, True) for n in band.shape]
    spectrum = rfft2(band, size)
    box = rfft2(np.ones((patch, patch)), size)
    total = irfft2(spectrum * np.conj(box), size)
    square = irfft2(rfft2(band**2, size) * np.conj(box), size)
    litness = irfft2(rfft2(lit, size) * np.conj(box), size)
    local = np.sqrt(np.maximum(square - total**2 / patch**2, 0))
    shape = (band.shape[0] - patch + 1, band.shape[1] - patch + 1)
    valid = (litness[: shape[0], : shape[1]] > 0.95 * patch**2) & (local[: shape[0], : shape[1]] > 0.3 * patch)
    if valid.sum() < 20 * patch**2:
        return []
    found = []
    for cy, cx in peaks:
        if slides_onto_itself(band[cy - half : cy + half, cx - half : cx + half]):
            continue
        score = np.full(shape, -1.0)
        for variant in patch_variants(band, cy, cx, patch):
            t = variant - variant.mean()
            # A patch that is one dot on nothing matches every other dot: ask for structure.
            if (t**2).sum() ** 2 / (t.size * (t**4).sum() + 1e-9) < 0.12:
                break
            values = irfft2(spectrum * np.conj(rfft2(t, size)), size)
            values = values[: shape[0], : shape[1]] / (np.linalg.norm(t) * local[: shape[0], : shape[1]] + 1e-9)
            score = np.maximum(score, np.where(valid, values, -1))
        if score.max() <= -1:
            continue
        sample = score[valid]
        sample = sample[sample > -1]
        middle = np.median(sample)
        spread = 1.4826 * np.median(np.abs(sample - middle))
        y, x = np.ogrid[: shape[0], : shape[1]]
        score[np.hypot(y - (cy - half), x - (cx - half)) < 0.75 * patch] = -1
        tops = np.argwhere((score == maximum_filter(score, half)) & (score > max(0.4, middle + 5 * spread)))
        # Many good copies weigh more than one: a star field has a lookalike for anything.
        total = float(sum((score[tuple(q)] - middle) / spread - 5 for q in tops))
        at = [(int(a + half), int(b + half)) for a, b in sorted(tops, key=lambda q: -score[tuple(q)])]
        found.append((total, (int(cy), int(cx)), at))
    return found


def copy_window(image, mask, frame, side, patch, lo, hi):
    tile, lit = cut_lit(image, mask, frame, side)
    worst = {"score": 0.0, "copies": 0}
    if lit.mean() < 0.2:
        return worst
    found = copies_in(band_pass(tile, lit, lo, hi), lit, patch, 16)
    # One lookalike is chance: the third strongest patch of the window must have some too.
    found = sorted((f for f in found if f[2]), key=lambda f: -f[0])
    if len(found) < 3:
        return worst
    best = found[0]
    return {"score": found[2][0], "at": best[1], "to": best[2], "copies": len(best[2]), "frame": frame, "side": side, "patch": patch}


PICTURE = {}


def load_picture(image, mask, camera):
    PICTURE.update(image=image, mask=mask, camera=camera, blurred={1: image})


def run_task(task):
    kind, side, scale, extra, u, v = task
    blurred = PICTURE["blurred"]
    if scale not in blurred:
        blurred[scale] = gaussian_filter(PICTURE["image"], 0.4 * (scale - 1))
    frame = Frame(PICTURE["camera"], u, v, scale)
    run = lattice_window if kind == "lattice" else copy_window
    return kind, run(blurred[scale], PICTURE["mask"], frame, side, *extra)


def measure(path, link=None, panels=True):
    image = luminance(path)
    camera = Camera(link, image.shape[1], image.shape[0]) if link and "view=" in link else None
    mask = panel_mask(image.shape, camera if panels else None)
    levels = [("lattice", side, scale, (bands,)) for side, scale, bands in LEVELS]
    levels += [("copies", 512, scale, (patch, *band)) for patch, scale, band in COPY_LEVELS]
    tasks = [
        (kind, side, scale, extra, frame.u, frame.v)
        for kind, side, scale, extra in levels
        for frame in windows(image.shape, camera, mask, side, scale)
    ]
    with ProcessPoolExecutor(2, initializer=load_picture, initargs=(image, mask, camera)) as pool:
        results = list(pool.map(run_task, tasks))
    worst = {"lattice": {"score": 0.0}, "copies": {"score": 0.0, "copies": 0}}
    for kind, result in results:
        if result["score"] > worst[kind]["score"]:
            worst[kind] = result
    return image, mask, worst["lattice"], worst["copies"]


def outline(draw, frame, x, y, side, colour, width):
    """A square of the window, centred at texel (x, y) from its centre, drawn on the screen."""
    t = np.linspace(-side / 2, side / 2, 16)
    edge = np.full_like(t, side / 2)
    for xs, ys in [(t, -edge), (edge, t), (-t, edge), (-edge, -t)]:
        u, v = frame.screen(xs + x, ys + y)
        points = [(float(a), float(b)) for a, b in zip(u, v) if np.isfinite(a) and np.isfinite(b)]
        if len(points) > 1:
            draw.line(points, fill=colour, width=width)


def crop_of(image, mask, frame, side, size=600):
    tile, _ = frame.cut(image, mask, side)
    tile = tile / max(np.percentile(tile, 99.5), 1e-3)
    return Image.fromarray((np.clip(tile, 0, 1) * 255).astype(np.uint8)).resize((size, size), Image.LANCZOS).convert("RGB")


def sheet(path, image, mask, lattice, copies, out):
    """The picture with the worst window and copies marked, and both windows cut out beside it."""
    picture = Image.open(path).convert("RGB")
    draw = ImageDraw.Draw(picture)
    width = max(3, picture.width // 700)
    panels = []
    if "frame" in lattice:
        frame, side, (dx, dy) = lattice["frame"], lattice["side"], lattice["lag"]
        outline(draw, frame, 0, 0, side, (255, 220, 0), width)
        crop = crop_of(image, mask, frame, side)
        pen = ImageDraw.Draw(crop)
        k = crop.width / side
        # The period as a chain of steps across the window: equal marks should sit on equal knots.
        for n in range(-4, 5):
            x, y = 300 + n * dx * k, 300 + n * dy * k
            pen.ellipse([x - 7, y - 7, x + 7, y + 7], outline=(255, 220, 0), width=2)
            if 0 <= x < 600 and 0 <= y < 600:
                outline(draw, frame, n * dx, n * dy, max(12, side / 40), (255, 220, 0), width)
        pen.text((8, 8), f"lattice window, step {np.hypot(dx, dy) * frame.scale:.0f} texel-px", fill=(255, 220, 0))
        panels.append(crop)
    if "frame" in copies:
        frame, side, patch = copies["frame"], copies["side"], copies["patch"]
        crop = crop_of(image, mask, frame, side)
        pen = ImageDraw.Draw(crop)
        k = crop.width / side
        for n, (cy, cx) in enumerate([copies["at"], *copies["to"][:12]]):
            colour = (255, 60, 60) if n == 0 else (0, 220, 255)
            pen.rectangle([(cx - patch / 2) * k, (cy - patch / 2) * k, (cx + patch / 2) * k, (cy + patch / 2) * k], outline=colour, width=3)
            outline(draw, frame, cx - side / 2, cy - side / 2, patch, colour, width)
        pen.text((8, 8), "copy window: red = patch, blue = its copies", fill=(255, 60, 60))
        panels.append(crop)
    picture.thumbnail((1400, 1400))
    canvas = Image.new("RGB", (picture.width + 600 * bool(panels), max(picture.height, 600 * len(panels))))
    canvas.paste(picture, (0, 0))
    for n, panel in enumerate(panels):
        canvas.paste(panel, (picture.width, 600 * n))
    canvas.save(out)


def report(name, image, lattice, copies):
    flagged = lattice["score"] > LATTICE_LIMIT or copies["score"] > COPY_LIMIT
    line = f"{'REPEATS' if flagged else 'ok     '} {name}"
    if "frame" in lattice:
        frame, (dx, dy) = lattice["frame"], lattice["lag"]
        texels = np.hypot(dx, dy)
        period = f"{texels * frame.pc:.0f} pc, " if frame.pc else ""
        u, v = frame.screen(np.array([0.0, dx]), np.array([0.0, dy]))
        line += (
            f" | lattice {lattice['score']:.1f} sigma (limit {LATTICE_LIMIT}), r {lattice['correlation']:.2f}, period {period}{np.hypot(u[1] - u[0], v[1] - v[0]):.0f} px,"
            f" support {lattice['support']}, window at {frame.u:.0f},{frame.v:.0f}"
        )
    line += f" | copies {copies['score']:.0f} (limit {COPY_LIMIT:.0f}), {copies['copies']} of one patch"
    return flagged, line


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("pictures", nargs="+", help="screenshots, or workbench deep links to shoot")
    parser.add_argument("--link", help="the deep link a screenshot was taken at, or a file that holds it")
    parser.add_argument("--sheet", help="write the marked picture here (a folder when there are several pictures)")
    args = parser.parse_args()
    any_flagged = False
    for n, source in enumerate(args.pictures):
        # A link is shot canvas alone; a screenshot still has the workbench's panels to mask.
        if source.startswith("http"):
            link, path, panels, name = source, shoot(source), False, f"link-{n + 1}.png"
        else:
            link, path, panels, name = args.link, source, True, Path(source).name
            if link and not link.startswith("http"):
                link = Path(link).read_text()
        image, mask, lattice, copies = measure(path, link, panels)
        flagged, line = report(name, image, lattice, copies)
        any_flagged |= flagged
        print(line, flush=True)
        if args.sheet:
            out = Path(args.sheet)
            if len(args.pictures) > 1 or out.is_dir():
                out.mkdir(parents=True, exist_ok=True)
                out = out / f"{Path(name).stem}.png"
            sheet(path, image, mask, lattice, copies, out)
    # 2 = a repeat was found, so a gate can tell it from a crash.
    sys.exit(2 if any_flagged else 0)


if __name__ == "__main__":
    main()
