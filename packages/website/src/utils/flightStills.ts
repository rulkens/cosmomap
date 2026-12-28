import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

import type { FlightStill } from '../@types/FlightStill';
import type { FlightStillSources } from '../@types/FlightStillSources';
import { FLIGHT_CUTOUTS } from '../data/flightCutouts.ts';

// Shot by `npm run site:flight-stills`, one pair per stop id.
const FILES = import.meta.glob<{ default: ImageMetadata }>('../assets/flight/*.avif', {
  eager: true,
});

// The committed file is the large candidate, served untouched; the small one
// and the WebP fallbacks are derived at build. `sizes` is the width a still
// really has once it covers a full-height stage, which is wider than the screen
// whenever the screen is narrower than the picture's shape.
const SHAPES = {
  portrait: { small: 480, sizes: 'max(100vw, 45vh)' },
  landscape: { small: 1600, sizes: 'max(100vw, 177.78vh)' },
} as const;

/** Responsive sources for each flight stop's stills; a stop with no committed still fails the build. */
export async function flightStills(ids: readonly string[]): Promise<FlightStill[]> {
  const committed = (name: string): ImageMetadata => {
    const file = FILES[`../assets/flight/${name}.avif`]?.default;
    if (!file) throw new Error(`No flight picture "${name}": run npm run site:flight-stills`);
    return file;
  };
  const sources = async (id: string, shape: keyof typeof SHAPES): Promise<FlightStillSources> => {
    const file = committed(`${id}-${shape}`);
    const { small, sizes } = SHAPES[shape];
    const [avifSmall, webpSmall, webpFull] = await Promise.all([
      getImage({ src: file, width: small, format: 'avif', quality: 50 }),
      getImage({ src: file, width: small, format: 'webp', quality: 72 }),
      getImage({ src: file, width: file.width, format: 'webp', quality: 72 }),
    ]);
    return {
      avif: `${avifSmall.src} ${small}w, ${file.src} ${file.width}w`,
      webp: `${webpSmall.src} ${small}w, ${webpFull.src} ${file.width}w`,
      sizes,
      src: webpFull.src,
      width: file.width,
      height: file.height,
    };
  };
  return Promise.all(
    ids.map(async (id) => {
      const scale = FLIGHT_CUTOUTS.scale[id];
      return {
        portrait: await sources(id, 'portrait'),
        landscape: await sources(id, 'landscape'),
        cutout: scale
          ? {
              portrait: committed(`${id}-cutout-portrait`).src,
              landscape: committed(`${id}-cutout-landscape`).src,
              scale,
            }
          : undefined,
      };
    }),
  );
}
