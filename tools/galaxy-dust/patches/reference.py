"""A small case for the port: one library galaxy, a 64 x 64 cut of m51's painted arms, the patch each
block took, and what came out. A port replays the picks, so it needs no random stream. The cut itself
(`channels`, `input`) is fixed data, read from the committed case.
usage: reference.py <data/raw/galaxy-dust> [out folder]   (default: the committed reference/)"""
import json, pathlib, sys
import numpy as np
import light, sources, synth

SOURCE, RADIUS_KPC = 'ngc0628', 6.316
HERE = pathlib.Path(__file__).resolve().parent / 'reference'

raw = sys.argv[1]
out = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else HERE
given_layout = {a['name']: a for a in json.loads((HERE / 'reference.json').read_text())['layers']}
held = np.fromfile(HERE / 'reference.f32', '<f4')


def committed(name):
    a = given_layout[name]
    return held[a['offset']:a['offset'] + np.prod(a['shape'])].reshape(a['shape'])


galaxies = {SOURCE: sources.source_galaxies(raw)[SOURCE]}
lib = synth.Library(galaxies, light.Sources(raw, galaxies))
channels, given = committed('channels'), committed('input')
picks, detail = [], {}
pattern, _ = synth.synthesise(lib, channels, 1, picks, detail)
arrays = {f'library.{k}': v.reshape(lib.size[0, 1], lib.size[0, 0]) for k, v in {**lib.f, **lib.extra}.items()}
arrays.update(channels=channels, input=given, pattern=pattern, dust=synth.dust(channels, pattern, RADIUS_KPC))
arrays.update({f'detail.{k}': v for k, v in detail.items()})
arrays.update({f'light.{k}': v.astype(np.float32) for k, v in light.compose(given, detail, RADIUS_KPC).items()})
layout, offset = [], 0
for name, a in arrays.items():
    layout.append(dict(name=name, shape=a.shape, offset=offset))
    offset += a.size
np.concatenate([a.astype('<f4').ravel() for a in arrays.values()]).tofile(out / 'reference.f32')
with open(out / 'reference.json', 'w') as handle:
    json.dump(dict(block=synth.BLOCK, overlap=synth.OVERLAP, sourceWind=float(lib.wind[0]), layers=layout,
                   radiusKpc=RADIUS_KPC, picks=picks), handle)
print(len(picks), 'blocks,', offset * 4, 'bytes')
