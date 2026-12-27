import type { GalaxyBar } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyBar';
import type { GalaxyBarGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyBarGuide';

/** A guide bar's blobs in the bar's own size, and how wide and tall it is per half-length. */
export function barShapeOfGuide(
  bar: GalaxyBarGuide,
): Pick<GalaxyBar, 'blobs'> & { readonly width: number; readonly height: number } {
  const widest = Math.max(...bar.blobs.map(([, , across]) => across));
  const tallest = Math.max(...bar.blobs.map(([, , , polar]) => polar));
  const total = bar.blobs.reduce((sum, blob) => sum + blob[4], 0);
  return {
    width: widest / bar.length,
    height: tallest / bar.length,
    blobs: bar.blobs.map(([offset, along, across, polar, share]) => ({
      offset: offset / bar.length,
      along: along / bar.length,
      across: across / widest,
      polar: polar / tallest,
      share: share / total,
    })),
  };
}
