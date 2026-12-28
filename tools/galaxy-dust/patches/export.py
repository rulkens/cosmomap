"""The patch library as the app fetches it: public/lut/dustPatches/library.{bin,json}, of the sources
`light.SOURCES` names: dust and light come from the same ones, so one pick places both.
usage: export.py <data/raw/galaxy-dust> [out folder] [light folder]
(defaults: the app's public/lut/dustPatches; the light's `<id>/measured/` is read from the first folder)

Per galaxy, its usable box: flow angle (u16 of pi, high bytes then low), arm distance (i8), one bit a
cell each for "may be a block's centre" and "usable", then a u8 per channel (CHANNELS), each at its
own offset. Radius, level
and curvature are derived on load. """
import json, pathlib, sys
import numpy as np
import light, sources, synth

# a byte's range per channel; `log` spreads it for a long tail
CHANNELS = dict(dust=dict(max=4.0), young=dict(max=light.MOST, log=True), old=dict(max=4.0),
                colour=dict(min=-0.5, max=0.5))


def packed(a, min=0.0, max=1.0, log=False):
    share = np.log1p(a.clip(0, max)) / np.log1p(max) if log else (a.clip(min, max) - min) / (max - min)
    return np.rint(share * 255).astype(np.uint8)

galaxies_in = sources.source_galaxies(sys.argv[1])
lit = sys.argv[3] if len(sys.argv) > 3 else sys.argv[1]
lib = synth.Library(galaxies_in, light.Sources(lit, galaxies_in))
out = sys.argv[2] if len(sys.argv) > 2 else pathlib.Path(__file__).resolve().parents[3] / 'public/lut/dustPatches'
galaxies, chunks, offset = [], [], 0
for k, name in enumerate(lib.names):
    (w, h), base = lib.size[k], lib.base[k]
    plane = {**lib.f, **lib.extra}
    field = {n: m[base:base + w * h].reshape(h, w) for n, m in plane.items()}
    y, x = np.nonzero(field['inside'] > 0.5)
    y0, y1, x0, x1 = max(y.min() - 2, 0), min(y.max() + 3, h), max(x.min() - 2, 0), min(x.max() + 3, w)
    crop = {n: a[y0:y1, x0:x1] for n, a in field.items()}
    centre = np.zeros((h, w), bool)
    mine = lib.centres[lib.centres[:, 2] == k]
    centre[mine[:, 1], mine[:, 0]] = True
    # ln r is linear in ln(cells from the disc's centre): recover the cell's size from it
    gy, gx = h / 2 - 0.5, w / 2 - 0.5
    far = np.hypot(np.arange(w) - gx, np.arange(h)[:, None] - gy)
    ring = (far > 10) & (far < min(h, w) / 2 - 2)
    cell_kpc = float(np.exp(np.median(field['lnr'][ring] - np.log(far[ring]))))
    angle = np.mod(0.5 * np.arctan2(crop['s2'], crop['c2']), np.pi)
    turn = (np.rint(angle / np.pi * 65536) % 65536).astype(np.uint16).ravel()
    part = [(turn >> 8).astype(np.uint8), (turn & 255).astype(np.uint8),
            np.rint(crop['dist'].clip(-1, 1) * 127).astype(np.int8).view(np.uint8).ravel(),
            np.packbits(centre[y0:y1, x0:x1].ravel(), bitorder='little'),
            np.packbits((crop['inside'] > 0.5).ravel(), bitorder='little')]
    at = {}
    for channel, how in CHANNELS.items():
        at[channel] = offset + sum(p.size for p in part)
        part.append(packed(crop['v' if channel == 'dust' else channel], **how).ravel())
    galaxies.append(dict(name=name, width=int(x1 - x0), height=int(y1 - y0), offset=offset, channels=at,
                         wind=float(lib.wind[k]), centreX=float(gx - x0), centreY=float(gy - y0), cellKpc=cell_kpc))
    chunks += part
    offset += sum(p.size for p in part)
blob = np.concatenate(chunks)
blob.tofile(f'{out}/library.bin')
with open(f'{out}/library.json', 'w') as handle:
    json.dump(dict(channels=CHANNELS, galaxies=galaxies), handle)
print(len(galaxies), 'galaxies,', blob.size, 'bytes,', max(lib.f['v']), 'largest v')
