/**
 * writeMeasuredWarps — writes each galaxy's published or typical warp as `<id>/measured/warp.json`.
 * Usage: npx tsx tools/galaxy-dust/writeMeasuredWarps.ts [galaxyDustDir] [id…]
 */
import { rawDataPath } from '../utils/io/rawDataRegistry';
import { MEASURED_WARPS } from './measuredWarps.constants';
import { measuredGalaxyIds } from './utils/measuredGalaxyIds';
import { writeMeasurements } from './utils/writeMeasurements';

const [dustDir = rawDataPath('galaxy-dust.dir'), ...named] = process.argv.slice(2);
const rows = Object.keys(MEASURED_WARPS) as (keyof typeof MEASURED_WARPS)[];

for (const id of named.length > 0 ? named : measuredGalaxyIds(dustDir)) {
  const row = rows.find((name) => name === id) ?? 'typical';
  const { warpStrength, warpStart, warpTwist, source } = MEASURED_WARPS[row];
  // The model's edge height is 0.4 x strength radii.
  const value = { height: 0.4 * warpStrength, start: warpStart, twist: warpTwist };
  writeMeasurements(dustDir, id, 'warp', { 'disc.warp': { value, source } });
  console.log(id, source.kind, JSON.stringify(value));
}
