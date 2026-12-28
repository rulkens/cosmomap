import type { GalaxyOutline } from '../../../src/@types/galaxy/GalaxyOutline';
import { centreParts } from '../../../src/utils/galaxy/structure/centreParts';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';

/** A bar's cross Gaussian reaches its drawn edge at 2 sigma: `splitGalaxyCentre.py`'s footprint. */
const BAR_SIGMAS = 2;
/** A drawn bulge's edge over its half-light radius (M51: drawn 0.082, fitted 0.039). */
const BULGE_EDGE_RADII = 2;
/** A bar's height over its width where none was measured: `typicalGalaxy`'s 0.24 / 0.18. */
const BAR_HEIGHT_PER_WIDTH = 4 / 3;

/**
 * The sizes and angle the owner's centre outlines state, as measurements in the galaxy's own units:
 * `scale` is outline radius 1 in the galaxy's. An outline never carries light, and the part not
 * outlined is left to `centre`, the measured values.
 */
export function outlineMeasurements(
  outlines: readonly GalaxyOutline[],
  scale: number,
  centre: GalaxyMeasurements,
  from: string,
): GalaxyMeasurements {
  const { bar, bulge } = centreParts(outlines);
  const source = { kind: 'edited', from } as const;
  const of = (value: number) => ({ value, source });
  const out: { -readonly [Name in keyof GalaxyMeasurements]: GalaxyMeasurements[Name] } = {};
  if (bulge) out['bulge.radius'] = of((Math.sqrt(bulge.a * bulge.b) * scale) / BULGE_EDGE_RADII);
  if (bar) {
    const width = (Math.min(bar.a, bar.b) * scale) / BAR_SIGMAS;
    const measuredWidth = centre['bar.width']?.value as number | undefined;
    const tall = measuredWidth
      ? (centre['bar.height']!.value as number) / measuredWidth
      : BAR_HEIGHT_PER_WIDTH;
    // `a` is the half-axis along `angle`, the longer one in a normalised outline.
    out['bar.length'] = of(Math.max(bar.a, bar.b) * scale);
    out['bar.width'] = of(width);
    out['bar.height'] = of(width * tall);
    out['bar.angle'] = { value: bar.angle, unit: 'radians', source };
  }
  return out;
}
