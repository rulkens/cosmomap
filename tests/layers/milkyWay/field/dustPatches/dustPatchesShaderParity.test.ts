import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as constants from '../../../../../src/layers/milkyWay/field/dustPatches/data/dustPatches.constants';

const shaderOf = (module: string) =>
  readFileSync(`src/services/gpu/shaders/milkyWay/dustPatches/${module}.wesl`, 'utf8');
const shader = shaderOf('dustPatches');

describe('dustPatches.wesl constants', () => {
  it.each(['BLOCK', 'OVERLAP', 'DRAWN', 'KEPT', 'REGION'] as const)('%s is the TS one', (name) => {
    const declared = new RegExp(`const ${name}: u32 = (\\d+)u;`).exec(shader)?.[1];
    expect(Number(declared)).toBe(constants[`DUST_PATCHES_${name}`]);
  });
});

describe('flow.wesl constants', () => {
  it.each([
    ['FLOW_BINS', constants.DUST_PATCHES_FLOW_BINS],
    ['SHARPEST', constants.DUST_PATCHES_SHARPEST],
  ] as const)('%s is the TS one', (name, value) => {
    const declared = new RegExp(`const ${name}: \\w+ = ([\\d.]+)u?;`).exec(shaderOf('flow'))?.[1];
    expect(Number(declared)).toBe(value);
  });
});

describe('the by-ring buffers', () => {
  const numberOf = (module: string, name: string) =>
    Number(new RegExp(`const ${name}: u32 = (\\d+)u;`).exec(shaderOf(module))?.[1]);

  it('hold as many bins and table rows as the shaders write', () => {
    expect(numberOf('ringSums', 'RING_SUM_BINS')).toBe(constants.DUST_PATCHES_RING_SUM_BINS);
    expect(numberOf('drawnMaps', 'BINS')).toBe(constants.DUST_PATCHES_RING_SUM_BINS);
    // the last table is the measured rings' own means
    expect(numberOf('tables', 'TABLE_OWN') + numberOf('drawnMaps', 'BINS')).toBe(
      constants.DUST_PATCHES_TABLES,
    );
  });
});
