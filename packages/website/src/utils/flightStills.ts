import { getImage } from 'astro:assets';
import type { ImageMetadata } from 'astro';

import type { FlightStill } from '../@types/FlightStill';
import type { FlightStillSources } from '../@types/FlightStillSources';

// Shot by `npm run site:flight-stills`, one pair per stop id.
const FILES = import.meta.glob<{ default: ImageMetadata }>('../assets/flight/*.avif', {
  eager: true,
});

// The committed file is the large candidate, served untouched; the smaller ones and the WebP
// fallbacks are derived at build. Upright has none: a phone's screen needs more than 720 px. `sizes` is the width a still
// really has once it covers a full-height stage, which is wider than the screen
// whenever the screen is narrower than the picture's shape.
const SHAPES = {
  portrait: { smaller: [], sizes: 'max(100vw, 45vh)' },
  landscape: { smaller: [1600], sizes: 'max(100vw, 177.78vh)' },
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
    const { smaller, sizes } = SHAPES[shape];
    const webp = (width: number) => getImage({ src: file, width, format: 'webp', quality: 72 });
    const [webpFull, candidates] = await Promise.all([
      webp(file.width),
      Promise.all(
        smaller.map(async (width) => ({
          width,
          avif: await getImage({ src: file, width, format: 'avif', quality: 50 }),
          webp: await webp(width),
        })),
      ),
    ]);
    const srcSet = (format: 'avif' | 'webp', full: string): string =>
      [...candidates.map((c) => `${c[format].src} ${c.width}w`), `${full} ${file.width}w`].join(
        ', ',
      );
    return {
      avif: srcSet('avif', file.src),
      webp: srcSet('webp', webpFull.src),
      sizes,
      src: webpFull.src,
      width: file.width,
      height: file.height,
    };
  };
  return Promise.all(
    ids.map(async (id) => ({
      portrait: await sources(id, 'portrait'),
      landscape: await sources(id, 'landscape'),
    })),
  );
}
