import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';

/** Coverage below which a cell is stored as unmeasured; the same bar `splitDustGuide` reads at. */
const KNOWN_COVERAGE = 0.6;
/** Share of measured cells that fit under `max`: a few nuclear cells must not flatten the rest. */
const QUANTILE = 0.995;

export function encodeDustGuide({ column, coverage }: GalaxyDustGuide): {
  readonly bytes: Uint8Array;
  readonly max: number;
} {
  const measured = column.filter((_, cell) => coverage[cell]! >= KNOWN_COVERAGE).sort();
  const max = measured[Math.ceil(QUANTILE * (measured.length - 1))] || 1;
  const bytes = Uint8Array.from(column, (value, cell) =>
    coverage[cell]! < KNOWN_COVERAGE
      ? 0
      : // A measured black cell takes 1: 0 is taken.
        Math.max(1, Math.round(255 * Math.sqrt(Math.min(value / max, 1)))),
  );
  return { bytes, max };
}
