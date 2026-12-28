import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyDiscLayout } from '../../@types/layout/GalaxyDiscLayout';

/**
 * The dust of the elliptical that has some: most have none (null). Else a small disc round the
 * nucleus, or a lane across it. The starlight is the spheroid's alone.
 */
export function ellipticalLayout(seed: number): GalaxyDiscLayout | null {
  const rng = mulberry32(seed ^ 0x45300000);
  const between = (low: number, high: number) => low + (high - low) * rng();
  const draw = rng();
  // A quarter of ellipticals hold dust (docs/research/galaxy-types-dust.md).
  if (draw > 0.24) return null;
  const lane = draw > 0.14;
  const size = lane ? between(0.1, 0.16) : between(0.06, 0.09);
  const angle = between(0, Math.PI);
  return {
    stars: [],
    holes: [],
    dust: {
      // A map spreads `av` over the whole disc, so a small feature takes its share of it.
      av: size * size * (lane ? 0.35 : 0.6),
      lumpiness: 0,
      fray: lane ? 0.4 : 0.1,
      rings: 256,
      // Gaussian, never a ring: round a saturated nucleus an edge reads as a drawn circle.
      blobs: [
        {
          x: 0,
          z: 0,
          major: lane ? size : size * 0.7,
          minor: size * (lane ? 0.13 : 0.4),
          angle,
          share: 1,
        },
      ],
      seed: seed % 9973,
    },
  };
}
