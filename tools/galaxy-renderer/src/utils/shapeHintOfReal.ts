import type { ShapeHint } from '../../@types/data/ShapeHint';
import type { ShapeGroup } from '../../../../src/layers/milkyWay/document/@types/ShapeGroup';
import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { SHAPE_DISTRIBUTIONS } from '../../../../src/layers/milkyWay/document/data/shapeDistributions.constants';
import { SHAPE_SOURCES } from '../../../../src/layers/milkyWay/document/data/shapeSources.constants';
import { probabilityBelow } from './probabilityBelow';
import { smoothed } from './smoothed';
import { shapeRealText } from './shapeRealText';

const BINS = 32;

/**
 * The curve and words for a slider of the measured value `name`; null where nothing was measured.
 * `realOf` turns a slider position into the measured unit.
 */
export function shapeHintOfReal(
  group: ShapeGroup,
  name: ShapeValueName,
  value: number,
  range: { readonly min: number; readonly max: number },
  realOf: (position: number) => number,
): ShapeHint | null {
  const spread = SHAPE_DISTRIBUTIONS[group][name];
  if (!spread) return null;
  const { q, n, shares, source } = spread;

  const width = (range.max - range.min) / BINS;
  // Share of galaxies whose value draws below this position of the slider.
  const belowAt = (position: number): number => probabilityBelow(q, realOf(position));
  const smooth = shares
    ? Array.from({ length: BINS }, (_, i) => {
        // Read between the two counts this stretch of the slider lies between.
        const at = range.min - 1 + (i + 0.5) * width;
        const low = Math.floor(at);
        return (shares[low] ?? 0) * (1 - (at - low)) + (shares[low + 1] ?? 0) * (at - low);
      })
    : smoothed(
        Array.from(
          { length: BINS },
          (_, i) => belowAt(range.min + (i + 1) * width) - belowAt(range.min + i * width),
        ),
      );
  const top = Math.max(...smooth);

  // The 10th and 90th percentiles.
  const [low, high] = [shapeRealText(name, q[4]!), shapeRealText(name, q[12]!)];
  const below = shares
    ? shares.slice(0, Math.max(0, value - 1)).reduce((sum, share) => sum + share, 0)
    : belowAt(value);
  const under = Math.round(below * 100);
  const place =
    under >= 50
      ? `larger than ${Math.min(99, under)}% of them`
      : `smaller than ${Math.min(99, 100 - under)}% of them`;
  return {
    curve: smooth.map((s) => (top > 0 ? s / top : 0)),
    note: `Typical for ${group}: ${low} to ${high} (8 in 10). Yours is ${place}. From ${n} galaxies: ${SHAPE_SOURCES[source]}.`,
  };
}
