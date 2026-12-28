#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "scipy", "pillow"]
# ///
"""
drawArmFit.py: <work>/<id>/sheet.png: plain light | light + starting curves (thin yellow) + fit |
dust + fit. Arms are labelled A1.., spurs S1..; dashed stretches are unsure. y is down.
Usage: uv run --script drawArmFit.py <work> <effortRepo> <id>
"""

import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import armFrame as frame
from armStarts import start_curves

SIZE = 1100
# Radii from the centre to a panel's edge; `main` narrows it for a zoomed sheet.
EXTENT = 1.02
COLOURS = [(255, 80, 80), (60, 255, 120), (255, 150, 0), (0, 230, 255), (255, 90, 255), (255, 255, 90)]


def pixel(node):
    half = SIZE / 2
    unit = half / EXTENT
    return (
        half + unit * node["radius"] * np.cos(node["angle"]),
        half + unit * node["radius"] * np.sin(node["angle"]),
    )


def grey(polar, gain, floor_radius=0.06):
    top = np.percentile(polar[frame.ring_radius() > floor_radius], 99.3)
    picture = frame.disc_picture(polar, SIZE, EXTENT)
    value = np.clip(np.arcsinh(gain * np.clip(picture / top, 0, None)) / np.arcsinh(gain), 0, 1)
    return Image.fromarray((value * 255).astype(np.uint8)).convert("RGB")


def draw_fit(picture, curves):
    draw = ImageDraw.Draw(picture)
    font = ImageFont.load_default(size=24)
    counts = {"arm": 0, "spur": 0}
    for curve in curves:
        kind = curve["kind"]
        points = [pixel(n) for n in curve["nodes"]]
        if kind not in counts:
            draw.line(points, fill=(150, 150, 255), width=1)
            continue
        counts[kind] += 1
        colour = COLOURS[(counts[kind] - 1) % len(COLOURS)]
        for i, (a, b) in enumerate(zip(points, points[1:])):
            if not curve["nodes"][i].get("unsure") or i % 2 == 0:
                draw.line([a, b], fill=colour, width=3 if kind == "arm" else 2)
        # B: a branch no start curve covered.
        label = ("S" if kind == "spur" else "B" if curve["origin"] == "branch" else "A") + str(counts[kind])
        if kind == "arm" or counts[kind] <= 40:
            draw.text(points[-1], label, fill=colour, font=font if kind == "arm" else ImageFont.load_default(size=13))


def main(work, effort, galaxy, extent=None):
    global EXTENT
    EXTENT = float(extent or EXTENT)
    maps, info = frame.load_maps(work, galaxy)
    with open(os.path.join(work, galaxy, "full", "trace.json")) as handle:
        trace = json.load(handle)
    starts, origin = start_curves(work, effort, galaxy)
    plain = grey(maps["total"], 25)
    light = plain.copy()
    draw = ImageDraw.Draw(light)
    for curve in starts:
        points = []
        angle = np.unwrap([n["angle"] for n in curve["nodes"]])
        points = [pixel({"angle": a, "radius": n["radius"]}) for a, n in zip(angle, curve["nodes"])]
        draw.line(points, fill=(255, 220, 0), width=1)
    draw_fit(light, trace["curves"])
    dust = grey(np.where(maps["covered"], maps["dust"], 0), 8)
    draw_fit(dust, trace["curves"])
    sheet = Image.new("RGB", (3 * SIZE + 16, SIZE + 40), (40, 0, 0))
    for i, panel in enumerate((plain, light, dust)):
        sheet.paste(panel, (i * (SIZE + 8), 40))
    title = f"{galaxy}   light (g+r) | light + start curves (thin yellow: {origin}) + fit | dust + fit      {'zoomed to r ' + extent if extent else 'radius 1 = full disc'}"
    ImageDraw.Draw(sheet).text((10, 6), title, fill=(255, 255, 255), font=ImageFont.load_default(size=26))
    sheet.save(os.path.join(work, galaxy, "zoom.png" if extent else "sheet.png"))


if __name__ == "__main__":
    main(*sys.argv[1:5])
