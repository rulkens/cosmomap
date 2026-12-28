#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow"]
# ///
"""
fetchGalaxyTruth.py: the inputs of the arm and type truth sets, resumable, two requests at most.
Usage: uv run --script tools/galaxy-truth/fetchGalaxyTruth.py data/seeds/galaxy_truth.seed.json data/raw/galaxy-truth
"""
import gzip
import hashlib
import http.client
import io
import json
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image

GZ3D_HOST = "dr17.sdss.org"
GZ3D_DIR = "/sas/dr17/env/MANGA_MORPHOLOGY/galaxyzoo3d/v4_0_0/"
VIZIER = "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=J/A%2BA/532/A74/{}&-out.all&-out.max=unlimited"
AGENT = {"User-Agent": "galaxy-truth-fetch/1"}
# EFIGI numerical Hubble types per class; S0/a (0) and dwarf ellipticals (11) belong to none.
T_RANGE = {"elliptical": (-6, -4), "lenticular": (-3, -1), "spiral": (1, 7), "magellanic": (8, 9), "irregular": (10, 10)}


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=90) as reply:
                return reply.read()
        except OSError:
            time.sleep(5 * (attempt + 1))
    return None


def save(path, data):
    with open(path + ".part", "wb") as handle:
        handle.write(data)
    os.replace(path + ".part", path)


def fetch_gz3d(names, folder):
    """One kept-alive connection: connecting to the archive is slow and flaky, transfers are not."""
    connection = None
    for name in names:
        path = os.path.join(folder, name)
        if os.path.exists(path):
            continue
        for _ in range(6):
            try:
                connection = connection or http.client.HTTPSConnection(GZ3D_HOST, timeout=45)
                connection.request("GET", GZ3D_DIR + name, headers=AGENT)
                reply = connection.getresponse()
                data = reply.read()
                if reply.status != 200:
                    raise OSError(reply.status)
                gzip.decompress(data)
                save(path, data)
                break
            except (OSError, http.client.HTTPException, EOFError):
                connection = None
                time.sleep(3)
        else:
            print(f"{name}: failed, run again")


def read_tsv(path):
    with open(path, encoding="utf-8", errors="replace") as handle:
        lines = [line.rstrip("\n") for line in handle if line.strip() and not line.startswith("#")]
    head = lines[0].split("\t")
    rule = next(i for i, line in enumerate(lines) if set(line.replace("\t", "")) <= {"-"})
    return [dict(zip(head, (cell.strip() for cell in line.split("\t")))) for line in lines[rule + 1 :]]


def number(text, default=None):
    try:
        return float(text)
    except ValueError:
        return default


def type_class(t, bar):
    kind = next((kind for kind, (low, high) in T_RANGE.items() if low <= t <= high), None)
    if kind != "spiral":
        return kind
    return "barred-spiral" if bar >= 0.5 else "spiral" if bar == 0 else None


def confidence(row, t, kind):
    """Share of EFIGI's confidence interval in T that stays inside the class."""
    low, high = T_RANGE["spiral" if kind == "barred-spiral" else kind]
    span = [t] if number(row["b_T"]) is None else range(int(number(row["b_T"])), int(number(row["B_T"])) + 1)
    return round(sum(low <= value <= high for value in span) / len(span), 2)


def type_rows(raw, wanted):
    """EFIGI's expert labels for the seed's galaxies."""
    tables = {}
    for name in ("efigi", "pgc"):
        path = os.path.join(raw, f"efigi_{name}.tsv")
        if not os.path.exists(path):
            save(path, get(VIZIER.format(name)))
        tables[name] = read_tsv(path)
    geometry = {row["PGC"]: row for row in tables["pgc"]}
    rows = []
    for row in tables["efigi"]:
        if int(row["PGC"]) not in wanted:
            continue
        pgc = geometry[row["PGC"]]
        kind = type_class(int(row["T"]), number(row["barL"], 0))
        rows.append(
            dict(
                id=f"pgc{int(row['PGC'])}", type=kind, confidence=confidence(row, int(row["T"]), kind), t=int(row["T"]), tLow=number(row["b_T"]), tHigh=number(row["B_T"]),
                ra=float(row["RAJ2000"]), dec=float(row["DEJ2000"]), d25Arcsec=round(6 * 10 ** number(pgc["logD25"]), 1),
                axisRatio=round(10 ** -number(pgc["logR25"], 0), 3), paDeg=number(pgc["PA"]),
                inclinationAttr=number(row["inc"]), edgeOn=number(row["inc"], 0) >= 0.75 and kind != "elliptical",
                barLength=number(row["barL"]), armStrength=number(row["armS"]), perturbation=number(row["Pert"]),
                contamination=number(row["cont"]), bulgeToTotal=number(row["B/T"]),
            )
        )
    return sorted(rows, key=lambda r: hashlib.sha1(("pick" + r["id"]).encode()).hexdigest())


def fetch_cutout(row, folder):
    """Legacy Surveys DR9, or SDSS where Legacy has a hole."""
    path = os.path.join(folder, row["id"] + ".jpg")
    if os.path.exists(path):
        return
    scale = max(1.6 * row["d25Arcsec"] / 384, 0.12)
    where = f"ra={row['ra']}&dec={row['dec']}"
    data = get(f"https://www.legacysurvey.org/viewer/cutout.jpg?{where}&layer=ls-dr9&size=384&pixscale={scale:.4f}")
    grey = None if data is None else np.asarray(Image.open(io.BytesIO(data)).convert("L"))
    if grey is None or (grey < 3).mean() > 0.25 or grey.std() < 2:
        sdss = "https://skyserver.sdss.org/dr18/SkyServerWS/ImgCutout/getjpeg"
        data = get(f"{sdss}?{where}&scale={scale:.4f}&width=384&height=384")
        if data is None:
            return
        save(os.path.join(folder, row["id"] + ".sdss"), b"")
    save(path, data)


def main():
    seed_path, raw = sys.argv[1:]
    with open(seed_path) as handle:
        seed = json.load(handle)
    for folder in ("gz3d", "types"):
        os.makedirs(os.path.join(raw, folder), exist_ok=True)
    fetch_gz3d([row[0] for row in seed["arms"]], os.path.join(raw, "gz3d"))
    rows = type_rows(raw, set(seed["typePgc"]))
    with open(os.path.join(raw, "types.json"), "w") as handle:
        json.dump(rows, handle)
    with ThreadPoolExecutor(2) as pool:
        list(pool.map(lambda row: fetch_cutout(row, os.path.join(raw, "types")), rows))


if __name__ == "__main__":
    main()
