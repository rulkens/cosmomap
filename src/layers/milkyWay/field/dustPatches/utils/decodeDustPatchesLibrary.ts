import type { DustPatchesChannel } from '../@types/DustPatchesChannel';
import type { DustPatchesLibrary } from '../@types/DustPatchesLibrary';
import type { DustPatchesManifest } from '../@types/DustPatchesManifest';
import { DUST_PATCHES_BLOCK } from '../data/dustPatches.constants';
import { clampedGaussianBlur } from './clampedGaussianBlur';
import { flowBend } from './flowBend';
import { splineCoefficients } from './splineCoefficients';

/** The packed library to the shader's floats: radius, level, curvature and spline derived here. */
export function decodeDustPatchesLibrary(
  manifest: DustPatchesManifest,
  bytes: ArrayBuffer,
): DustPatchesLibrary {
  const total = manifest.galaxies.reduce((sum, g) => sum + g.width * g.height, 0);
  const cells = new Float32Array(12 * total);
  const galaxies = new Uint32Array(4 * manifest.galaxies.length);
  const centres: number[] = [];
  let base = 0;
  manifest.galaxies.forEach((galaxy, g) => {
    const { width, height, offset } = galaxy;
    const n = width * height;
    const flag = Math.ceil(n / 8);
    const high = new Uint8Array(bytes, offset, n);
    const low = new Uint8Array(bytes, offset + n, n);
    const dists = new Int8Array(bytes, offset + 2 * n, n);
    const centreBits = new Uint8Array(bytes, offset + 3 * n, flag);
    const usableBits = new Uint8Array(bytes, offset + 3 * n + flag, flag);
    const channel = (name: DustPatchesChannel) => {
      const { min = 0, max, log } = manifest.channels[name];
      const value = log
        ? (byte: number) => Math.expm1((byte / 255) * Math.log1p(max))
        : (byte: number) => min + (byte / 255) * (max - min);
      return Float32Array.from(new Uint8Array(bytes, galaxy.channels[name], n), value);
    };
    const v = channel('dust');
    const young = splineCoefficients(channel('young'), width, height);
    const old = channel('old');
    const colour = channel('colour');
    // the direction with cos >= 0, as the shader reads the bend's sign from it
    const angle = Float32Array.from(high, (byte, i) => {
      const turn = byte * 256 + low[i]!;
      return ((turn > 32768 ? turn - 65536 : turn) / 65536) * Math.PI;
    });
    const level = clampedGaussianBlur(v, width, height, 5);
    const coef = splineCoefficients(v, width, height);
    const bend = flowBend(angle, width, height);
    for (let i = 0; i < n; i++) {
      const x = i % width;
      const y = (i - x) / width;
      const r = Math.hypot(x - galaxy.centreX, y - galaxy.centreY) * galaxy.cellKpc;
      cells.set(
        [
          dists[i]! / 127,
          Math.log(Math.max(r, 0.01)),
          level[i]!,
          angle[i]!,
          v[i]!,
          coef[i]!,
          bend[i]!,
          (usableBits[i >> 3]! >> (i & 7)) & 1,
          young[i]!,
          old[i]!,
          colour[i]!,
          0,
        ],
        12 * (base + i),
      );
      if (centreBits[i >> 3]! & (1 << (i & 7))) centres.push(x + y * 4096 + g * 2 ** 24);
    }
    galaxies.set([base, width, height, galaxy.wind > 0 ? 1 : 0], 4 * g);
    base += n;
  });
  if (centres.length === 0)
    throw new Error(`dust patches: no centre of ${DUST_PATCHES_BLOCK} cells`);
  return { cells, galaxies, centres: Uint32Array.from(centres) };
}
