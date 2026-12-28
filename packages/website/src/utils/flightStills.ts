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
  portrait: { widths: [], sizes: 'max(100vw, 45vh)' },
  landscape: { widths: [1600, 2560], sizes: 'max(100vw, 177.78vh)' },
} as const;

/** Responsive sources for each flight stop's stills; a stop with no committed still fails the build. */
export async function flightStills(ids: readonly string[]): Promise<FlightStill[]> {
  const sources = async (id: string, shape: keyof typeof SHAPES): Promise<FlightStillSources> => {
    const name = `${id}-${shape}`;
    const file = FILES[`../assets/flight/${name}.avif`]?.default;
    if (!file) throw new Error(`No flight picture "${name}": run npm run site:flight-stills`);
    const { widths, sizes } = SHAPES[shape];
    const derive = (width: number, format: 'avif' | 'webp', quality: number) =>
      getImage({ src: file, width, format, quality });
    // The derived widths, then the full-size picture.
    const srcSet = async (format: 'avif' | 'webp', quality: number, full: string) => {
      const smaller = widths
        .filter((width) => width < file.width)
        .map(async (width) => `${(await derive(width, format, quality)).src} ${width}w`);
      return [...(await Promise.all(smaller)), `${full} ${file.width}w`].join(', ');
    };
    const full = (await derive(file.width, 'webp', 72)).src;
    return {
      avif: await srcSet('avif', 50, file.src),
      webp: await srcSet('webp', 72, full),
      sizes,
      src: full,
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
