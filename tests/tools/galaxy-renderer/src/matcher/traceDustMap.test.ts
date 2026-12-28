/** A real dust map (NGC 1672 from JWST, 384 x 128) that once traced empty. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { padOuterRings } from '../../../../../tools/galaxy-dust/padOuterRings';
import { dustColumnMapToScoreImage } from '../../../../../tools/galaxy-renderer/src/matcher/dustScore/dustColumnMapToScoreImage';
import { parseArmNetWeights } from '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/net/parseArmNetWeights';
import { traceGalaxyStructure } from '../../../../../tools/galaxy-renderer/src/matcher/structureTrace/traceGalaxyStructure';

// One byte a cell, rings first: 0 is unobserved, else 1..255 is linear dust.
const bytes = readFileSync(new URL('./fixtures/ngc1672-dust.u8', import.meta.url));
const weights = new URL(
  '../../../../../tools/galaxy-renderer/src/matcher/learnedTrace/weights/armNet.f16.bin',
  import.meta.url,
);
const grid = { az: 384, rings: 128, rMin: 0.02, rMax: 1 };
const square = (value: (byte: number) => number) =>
  dustColumnMapToScoreImage(padOuterRings({ ...grid, column: Float32Array.from(bytes, value) }));

describe('traceGalaxyStructure on a dust map', () => {
  it('draws arms rather than nothing', { timeout: 60000 }, () => {
    const image = square((b) => (b ? (b - 1) / 254 : 0));
    const coverage = square((b) => (b ? 1 : 0)).column.map((v) => (v > 0.99 ? 1 : 0));
    const curves = traceGalaxyStructure(image, parseArmNetWeights(readFileSync(weights)), {
      coverage,
      dustMap: true,
    });
    expect(curves.filter((c) => c.kind === 'arm').length).toBeGreaterThan(0);
  });
});
