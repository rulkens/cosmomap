import type { MeasureRow } from '../../@types/data/MeasureRow';
import { MEASURE_ROWS } from './measureRows';

const NAMES = [
  'radiusKpc',
  'disc.height',
  'disc.warp.angle',
  'disc.warp.twist',
  'bulge.radius',
  'bar.length',
];

/** The galaxy sliders Field and Sprites share with Map: those the old generators read. */
export const SHAPE_ROWS: readonly MeasureRow[] = Object.values(MEASURE_ROWS)
  .flat()
  .filter((row) => NAMES.includes(row.name));
