import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyDiscLayout } from '../../@types/layout/GalaxyDiscLayout';
import type { GalaxyLayoutBlob } from '../../@types/layout/GalaxyLayoutBlob';
import { EXPONENTIAL_SHELLS } from '../../data/exponentialShells.constants';

/** A wider shell's slope is shallower than the light map's fall past it: a round outline there. */
const WIDEST_SHELL = 0.26;
/** Per disc light at the lens radius; its blur leaves 1.3x just inside, as NGC 4371 and 3166 show. */
const LENS_STEP = 0.55;
/** A lens as blobs on rings, (radius / its own, how many): evenly filled, so it ends in a step. */
const LENS_RINGS = [
  [0, 1],
  [0.2, 8],
  [0.4, 16],
  [0.6, 24],
  [0.8, 32],
] as const;
/**
 * A lens blob's sigma per lens radius. The slope of NGC 4371's and 3166's shelves (Legacy r) turns
 * over 0.2 to 0.4 of their radius; this blur makes it 0.36.
 */
const LENS_BLUR = 0.14;
const LENS_BLOBS = LENS_RINGS.reduce((sum, [, count]) => sum + count, 0);

/**
 * S0: a smooth old disc without arms or star formation, sometimes with a lens or a bar, and dust,
 * mostly none, else a small faint disc round the nucleus, smooth and in the plane.
 * `effective` is the disc's half-light radius, share of the radius.
 */
export function lenticularLayout(seed: number, effective = 0.25): GalaxyDiscLayout {
  const rng = mulberry32(seed ^ 0x53300000);
  const between = (low: number, high: number) => low + (high - low) * rng();
  // Bars in 46% of S0s (Laurikainen+2009), lenses in 45% (the CGS survey, arXiv:1806.06350).
  const hasBar = rng() < 0.45;
  const barAngle = between(0, Math.PI);
  const barRadius = between(0.8, 1.1) * effective;
  const hasLens = rng() < 0.45;
  const lensRadius = between(1, 1.4) * effective;
  const lensSquash = between(0.7, 0.95);
  const barShare = hasBar ? between(0.08, 0.16) : 0;
  const shells = EXPONENTIAL_SHELLS.map(([ratio, share]) => ({
    width: Math.min(ratio * effective, WIDEST_SHELL),
    share,
  }));
  /** The disc's surface light at the lens's edge, of a disc of light 1. */
  const atEdge = shells.reduce(
    (sum, { width, share }) =>
      sum + (share * Math.exp(-0.5 * (lensRadius / width) ** 2)) / (2 * Math.PI * width * width),
    0,
  );
  // The blobs fill out to about 0.9 of the lens radius.
  const step = LENS_STEP * atEdge * Math.PI * (0.9 * lensRadius) ** 2 * lensSquash;
  const lensShare = hasLens ? (step * (1 - barShare)) / (1 + step) : 0;
  const dustDraw = rng();

  const stars: GalaxyLayoutBlob[] = [];
  const add = (major: number, minor: number, angle: number, share: number): void => {
    stars.push({ x: 0, z: 0, major, minor, angle, share });
  };
  // Fat and faint: a narrow bar inside the bulge reads as a twisted core.
  if (hasBar) add(barRadius * 0.6, barRadius * 0.28, barAngle, barShare);
  if (hasLens) {
    const cos = Math.cos(barAngle);
    const sin = Math.sin(barAngle);
    for (const [at, count] of LENS_RINGS) {
      for (let i = 0; i < count; i++) {
        const turn = (2 * Math.PI * i) / count;
        const along = at * lensRadius * Math.cos(turn);
        const across = at * lensRadius * lensSquash * Math.sin(turn);
        stars.push({
          x: along * cos - across * sin,
          z: along * sin + across * cos,
          major: LENS_BLUR * lensRadius,
          minor: LENS_BLUR * lensRadius,
          angle: 0,
          share: lensShare / LENS_BLOBS,
        });
      }
    }
  }
  const rest = 1 - barShare - lensShare;
  for (const { width, share } of shells) add(width, width, 0, share * rest);

  // Occurrence and sizes after docs/research/galaxy-types-dust.md, disc radius taken as r25. A
  // map spreads `av` over the whole disc, so a feature's own column is `av` over its share of it.
  const round = { x: 0, z: 0, angle: 0, share: 1 };
  const blobs: GalaxyLayoutBlob[] = [];
  let av: number | undefined;
  if (dustDraw > 0.77) {
    // NGC 4526: a small disc round the nucleus.
    const outer = between(0.09, 0.15);
    // Gaussian: round a saturated nucleus an edge reads as a drawn circle.
    const major = outer * 0.7;
    blobs.push({ ...round, major, minor: major });
    av = outer * outer;
  }

  return {
    stars,
    holes: [],
    dust: {
      av,
      lumpiness: 0,
      fray: 0.1,
      rings: 256,
      blobs,
      seed: seed % 9973,
    },
  };
}
