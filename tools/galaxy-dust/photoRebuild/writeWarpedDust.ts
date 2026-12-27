/**
 * writeWarpedDust — a warped dust disc across an elliptical, from its published tilts: each ring's
 * footprint on the sky, laid into the document's disc plane, so it shows where the lane does from
 * where we see the galaxy, not from elsewhere. Adds `maps.dust` to `measured/spheroid.json`.
 * Usage: npx tsx tools/galaxy-dust/photoRebuild/writeWarpedDust.ts <dustDir> <jobs.json> <id>...
 * `<jobs.json>` states each galaxy's catalogue PA and axis ratio, which the viewer lays it out with.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { degToRad } from '../../../src/utils/math/degToRad';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import type { WarpedDust } from '../@types/WarpedDust';
import { writeMeasurements } from '../utils/writeMeasurements';

const WARPED_DUST: Readonly<Record<string, WarpedDust>> = {
  c77: {
    // Radius ″, inclination, position angle: Quillen et al. 2006 to 150″, Oosterloo et al.
    // 2009 (HI, preliminary) beyond, both as tabled in arXiv:0912.0632.
    rings: [
      [40, 89.7, 92],
      [50, 83.7, 102],
      [60, 82.9, 114],
      [70, 88.4, 124],
      [80, 98.7, 131],
      [90, 110.3, 131],
      [100, 117.1, 127],
      [110, 118.5, 125],
      [120, 116.7, 125],
      [130, 112.7, 127],
      [140, 107.6, 127],
      [150, 102.6, 126],
      [165, 105.5, 126.9],
      [180, 99.6, 125],
      [195, 94.2, 117.4],
      [245, 90, 110.3],
    ],
    // No published profile: an even disc, and the lane's densest column chosen.
    peakAv: 6,
    distanceMpc: 3.678,
    from: 'published warped-disc tilts (Quillen et al. 2006); even density',
  },
};
const GRID: GalaxyMapGrid = { kind: 'polar', columns: 192, rings: 128, rMin: 0.02 };
const [RADII, TURNS] = [600, 2000];

const [dustDir, jobsPath, ...ids] = process.argv.slice(2) as [string, string, ...string[]];
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

for (const id of ids) {
  const warped = WARPED_DUST[id];
  if (!warped) throw new Error(`${id}: no published warped dust`);
  const jobs = json(jobsPath) as readonly { id: string; paDeg: number; axisRatio: number }[];
  const { paDeg, axisRatio } = jobs.find((job) => job.id === id)!;
  const extent = json(join(dustDir, id, 'measured', 'extent.json')) as GalaxyMeasurements;
  const radiusKpc = extent.radiusKpc!.value as number;
  const radiusArcsec = (radiusKpc / (warped.distanceMpc * 1000)) * ((180 * 3600) / Math.PI);
  const major = degToRad(paDeg);
  // The cosine of the tilt an oblate disc of intrinsic axis ratio 0.2 shows that axis ratio at.
  const flat = Math.sqrt(Math.max(0, (axisRatio ** 2 - 0.04) / 0.96));

  const column = new Float32Array(GRID.columns * GRID.rings);
  const { rings } = warped;
  const [inner, outer] = [rings[0]![0], rings.at(-1)![0]];
  for (let i = 0; i < RADII; i++) {
    const r = inner + ((outer - inner) * (i + 0.5)) / RADII;
    const next = rings.findIndex(([radius]) => radius >= r);
    const [low, high] = [rings[next - 1]!, rings[next]!];
    const at = (r - low[0]) / (high[0] - low[0]);
    const inclination = degToRad(low[1] + at * (high[1] - low[1]));
    const angle = degToRad(low[2] + at * (high[2] - low[2]));
    for (let k = 0; k < TURNS; k++) {
      const turn = (2 * Math.PI * (k + 0.5)) / TURNS;
      const along = r * Math.cos(turn);
      const across = r * Math.sin(turn) * Math.cos(inclination);
      const east = along * Math.sin(angle) + across * Math.cos(angle);
      const north = along * Math.cos(angle) - across * Math.sin(angle);
      const x = (east * Math.sin(major) + north * Math.cos(major)) / radiusArcsec;
      const y = -(east * Math.cos(major) - north * Math.sin(major)) / radiusArcsec / flat;
      const radius = Math.hypot(x, y);
      if (radius >= 1) continue;
      const ring = Math.floor(
        GRID.rings * (1 - Math.log(Math.max(radius, GRID.rMin)) / Math.log(GRID.rMin)),
      );
      const spoke = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * GRID.columns);
      // The point's share of the disc's area, over its cell's: a ring's cells grow as radius².
      column[Math.max(0, ring) * GRID.columns + spoke]! +=
        r * GRID.rMin ** (-2 * (Math.max(0, ring) / GRID.rings));
    }
  }

  // Where a ring folds on the sky its column has no bound: the densest twentieth is levelled.
  const lit = column.filter((value) => value > 0).sort();
  const peak = lit[Math.floor(0.95 * lit.length)]!;
  let [sum, area] = [0, 0];
  for (const [cell, value] of column.entries()) {
    column[cell] = Math.min(value, peak);
    const size = GRID.rMin ** (-2 * (Math.floor(cell / GRID.columns) / GRID.rings));
    sum += column[cell]! * size;
    area += size;
  }
  const fit = json(join(dustDir, id, 'measured', 'spheroid.json')) as GalaxyMeasurements;
  writeMeasurements(dustDir, id, 'spheroid', {
    ...fit,
    'maps.dust': {
      value: encodeGalaxyMap(column, GRID, 'light'),
      source: { kind: 'published', from: warped.from },
    },
    'dust.meanAv': {
      value: (warped.peakAv * sum) / area / peak,
      source: { kind: 'typical', from: `a lane of A_V ${warped.peakAv} at its densest` },
    },
  });
  console.log(id, 'meanAv', ((warped.peakAv * sum) / area / peak).toFixed(3));
}
