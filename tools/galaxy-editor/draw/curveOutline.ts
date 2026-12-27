import type { DiscProjection } from '../@types/DiscProjection';
import type { GalaxyCurveNode } from '../../../src/@types/galaxy/GalaxyCurveNode';
import { bandOutline } from '../../../src/utils/galaxy/structure/curves/nodes/bandOutline';
import { svgPath } from './svgPath';

/**
 * SVG paths of a sampled curve in one picture: its crest line, the same line parted into sure and
 * unsure stretches, and its width band. A point the picture cannot draw breaks the line there.
 */
export function curveOutline(
  samples: readonly GalaxyCurveNode[],
  projection: Pick<DiscProjection, 'toScreen'>,
): { line: string; sure: string; doubt: string; band: string } {
  const place = (n: { angle: number; radius: number }) => projection.toScreen(n.angle, n.radius);
  const points = samples.map(place);
  // A sample's `unsure` covers the step to the next one; unbroken steps stay one dash run.
  const stretches = (unsure: boolean): string => {
    const takes = (i: number) => i >= 0 && Boolean(samples[i]!.unsure) === unsure;
    return points
      .slice(1)
      .map((to, i) => {
        if (!takes(i)) return '';
        return takes(i - 1) && points[i]
          ? svgPath([to]).replace('M', 'L')
          : svgPath([points[i]!, to]);
      })
      .join('');
  };
  const band = bandOutline(samples)
    .map(place)
    .filter((p) => p !== null);
  return {
    line: svgPath(points),
    sure: stretches(false),
    doubt: stretches(true),
    band: band.length ? `${svgPath(band)}Z` : '',
  };
}
