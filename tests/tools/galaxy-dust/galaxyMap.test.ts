import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import { galaxyMapCodesOf } from '../../../src/utils/galaxy/galaxyMapCodesOf';
import { galaxyMapOfCodes } from '../../../src/utils/galaxy/galaxyMapOfCodes';
import { reviveGalaxyMaps } from '../../../tools/galaxy-dust/utils/reviveGalaxyMaps';
import { storeGalaxyMaps } from '../../../tools/galaxy-dust/utils/storeGalaxyMaps';

// galaxyMap.py needs numpy, which only uv brings: without it (CI) there is nothing to run.
const python = (code: string) =>
  spawnSync(
    'uv',
    'run --offline -q --no-project --with numpy python -B -c'.split(' ').concat(code),
    {
      cwd: resolve(import.meta.dirname, '../../../tools/galaxy-dust'),
      encoding: 'utf8',
    },
  );
const ready = python('import numpy').status === 0;

const GRID = { kind: 'square', size: 2 } as const;
const CODES = {
  whole: [0, 1, 128, 255],
  fine: [0, 1 / 257, 128.5, 255].map((c) => Math.round(257 * c) / 257),
};

describe.skipIf(!ready)('galaxyMap.py', { timeout: 60_000 }, () => {
  it.each(Object.entries(CODES))('writes and reads %s codes as the app does', (_, codes) => {
    const ours = galaxyMapOfCodes(codes, GRID);
    const run = python(`
import json, galaxyMap
theirs = galaxyMap.stored(${JSON.stringify(codes)}, ${JSON.stringify(GRID)})
print(json.dumps([theirs, galaxyMap.codes(json.loads('${JSON.stringify(ours, storeGalaxyMaps)}')).tolist()]))
`);
    expect(run.stderr).toBe('');
    const [theirs, read] = JSON.parse(run.stdout, reviveGalaxyMaps) as [GalaxyMap, number[]];
    expect(theirs).toEqual(ours);
    galaxyMapCodesOf(ours).forEach((code, i) => expect(read[i]).toBeCloseTo(code, 4));
  });
});
