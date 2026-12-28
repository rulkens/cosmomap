import type { DustPatchesBlocks } from '../../../../src/layers/milkyWay/field/dustPatches/@types/DustPatchesBlocks';
import type { DustPatchesLibrary } from '../../../../src/layers/milkyWay/field/dustPatches/@types/DustPatchesLibrary';
import type { DustPatchesManifest } from '../../../../src/layers/milkyWay/field/dustPatches/@types/DustPatchesManifest';
import { decodeDustPatchesLibrary } from '../../../../src/layers/milkyWay/field/dustPatches/utils/decodeDustPatchesLibrary';
import { splineCoefficients } from '../../../../src/layers/milkyWay/field/dustPatches/utils/splineCoefficients';
import data from '../reference/reference.f32?url';
import meta from '../reference/reference.json';

const floats = new Float32Array(await (await fetch(data)).arrayBuffer());
const layer = (name: string) => {
  const { offset, shape } = meta.layers.find((l) => l.name === name)!;
  return floats.subarray(offset, offset + shape.reduce((n, v) => n * v, 1));
};

/** The painted picture the reference was made from, its cells a side and its radius. */
export const referenceInput = {
  input: new Float32Array(layer('input')),
  side: 64,
  radiusKpc: meta.radiusKpc,
};

/**
 * reference/ as the shader takes it, with the float library and with the packed one, for a target
 * whose arms wind as `wind` says.
 */
export async function referenceCase(wind: number) {
  const [height, width] = meta.layers[0]!.shape as [number, number];
  const names = [
    'dist',
    'lnr',
    'level',
    'c2',
    'v',
    'v',
    'bend',
    'inside',
    'young',
    'old',
    'colour',
  ];
  const fields = names.map((n) => layer(`library.${n}`));
  for (const i of [5, 8]) fields[i] = splineCoefficients(fields[i]!, width, height);
  const s2 = layer('library.s2');
  const cells = new Float32Array(12 * width * height);
  for (let i = 0; i < width * height; i++) {
    fields.forEach((field, f) => (cells[12 * i + f] = field[i]!));
    cells[12 * i + 3] = 0.5 * Math.atan2(s2[i]!, fields[3]![i]!);
  }
  // sourceWind 0 or the opposite of the target's both mean a mirrored source
  const mirrored = meta.sourceWind !== (wind ? 1 : -1);
  const float: DustPatchesLibrary = {
    cells,
    galaxies: Uint32Array.of(0, width, height, mirrored ? 1 - wind : wind),
    centres: Uint32Array.of(0),
  };

  const manifest: DustPatchesManifest = await (await fetch('/lut/dustPatches/library.json')).json();
  const bytes = await (await fetch('/lut/dustPatches/library.bin')).arrayBuffer();
  const packed = decodeDustPatchesLibrary(manifest, bytes);
  const galaxy = manifest.galaxies.findIndex((g) => g.name === 'ngc0628');
  const source = manifest.galaxies[galaxy]!;
  const crop = [width / 2 - 0.5 - source.centreX, height / 2 - 0.5 - source.centreY];

  const blocksOf = (index: number, [x0, y0]: number[]): DustPatchesBlocks => {
    const picks = meta.picks
      .map(([top, left, , x, y, flip]) => ({ top: top!, left: left!, x: x!, y: y!, flip: flip! }))
      .map((p) => ({
        ...p,
        wave: (p.left - meta.picks[0]![1]!) / 26 + (2 * (p.top - meta.picks[0]![0]!)) / 26,
      }))
      .sort((a, b) => a.wave - b.wave);
    const waves: DustPatchesBlocks['waves'] = [];
    picks.forEach((p, i) => {
      if (i === 0 || p.wave !== picks[i - 1]!.wave) waves.push({ first: i, count: 0 });
      waves[waves.length - 1]!.count++;
    });
    const words = picks.flatMap((p) => [
      p.top,
      p.left,
      0,
      0,
      index,
      p.x - x0!,
      p.y - y0!,
      p.flip ? 1 : 0,
    ]);
    return { data: Uint32Array.from(words), waves };
  };

  return {
    pattern: layer('pattern'),
    dust: layer('dust'),
    detail: {
      young: layer('detail.young'),
      old: layer('detail.old'),
      colour: layer('detail.colour'),
    },
    light: { young: layer('light.young'), old: layer('light.old'), colour: layer('light.colour') },
    sources: {
      floatLibrary: { library: float, blocks: blocksOf(0, [0, 0]) },
      packedLibrary: { library: packed, blocks: blocksOf(galaxy, crop.map(Math.round)) },
    },
  };
}
