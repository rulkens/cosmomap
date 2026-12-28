/**
 * traceGalaxyDust — trace arms and spurs on every extracted column map and write
 * `<id>/derived/trace.json`. Radii in it are in the map's unit; `disc` converts them.
 * Usage: npx tsx tools/galaxy-dust/traceGalaxyDust.ts [id…]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { dustColumnMapToScoreImage } from '../galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { parseArmNetWeights } from '../galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { traceGalaxyStructure } from '../galaxy-renderer/src/matcher/structureTrace/traceGalaxyStructure';
import { rawDataPath } from '../utils/io/rawDataRegistry';
import type { GalaxyDustSeedEntry } from './@types/GalaxyDustSeedEntry';
import { coverageCuts } from './coverageCuts';
import { padOuterRings } from './padOuterRings';

const TRACER = 'structure-trace-3';
const layers = parseArmNetWeights(
  readFileSync(
    new URL('../galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin', import.meta.url),
  ),
);
const ids = process.argv.slice(2);
const seed = JSON.parse(
  readFileSync(rawDataPath('galaxy-dust.seed'), 'utf8'),
) as GalaxyDustSeedEntry[];

for (const entry of seed) {
  if (ids.length > 0 && !ids.includes(entry.id)) continue;
  const folder = join(rawDataPath('galaxy-dust.dir'), entry.id, 'derived');
  // An illustration has no dust: its arm starlight is the map.
  const name = entry.method === 'arms-only' ? 'arms' : 'column';
  if (!existsSync(join(folder, `${name}.f32`))) continue;
  const grid = JSON.parse(readFileSync(join(folder, `${name}.json`), 'utf8')) as {
    az: number;
    rings: number;
    rMin: number;
    rMax: number;
  };
  const values = new Float32Array(new Uint8Array(readFileSync(join(folder, `${name}.f32`))).buffer);
  const covered = readFileSync(join(folder, 'coverage.u8'));
  const image = dustColumnMapToScoreImage(padOuterRings({ ...grid, column: values }));
  const coverage = dustColumnMapToScoreImage(
    padOuterRings({ ...grid, column: Float32Array.from(covered, (v) => (v ? 1 : 0)) }),
  ).column.map((v) => (v > 0.99 ? 1 : 0));
  const curves = traceGalaxyStructure(image, layers, { coverage, dustMap: name === 'column' });

  const radiusArcsec = entry.pixelScaleArcsec && entry.discRadiusPx * entry.pixelScaleArcsec;
  writeFileSync(
    join(folder, 'trace.json'),
    JSON.stringify({
      tracer: TRACER,
      curves,
      // Radius 1 of the trace is the map's edge (a mosaic's end), not the galaxy's.
      disc: {
        radiusArcsec,
        radiusKpc:
          radiusArcsec && entry.distanceMpc
            ? (radiusArcsec / 206265) * entry.distanceMpc * 1000
            : null,
        radiusOverR25: radiusArcsec && entry.r25Arcsec ? radiusArcsec / entry.r25Arcsec : null,
      },
      cutByCoverage: coverageCuts(curves, grid, covered),
    }),
  );
  console.log(
    entry.id,
    entry.heldOut ? 'held-out' : '',
    'arms',
    curves.filter((c) => c.kind === 'arm').length,
    'spurs',
    curves.filter((c) => c.kind === 'spur').length,
  );
}
