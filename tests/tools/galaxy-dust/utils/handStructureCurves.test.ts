import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { handStructureCurves } from '../../../../tools/galaxy-dust/utils/handStructureCurves';

const curve = (kind: string, angle: number, parent: string | null = null) => ({
  id: `${kind}-${angle}`,
  look: null,
  kind,
  parent,
  significance: 1,
  nodes: [0.2, 0.6].map((radius) => ({ angle, radius, width: 0.1, contrast: 1 })),
});
const annotation = (arms: unknown[]) =>
  JSON.stringify({
    version: 3,
    id: 'dust-x',
    disc: { radiusPx: 1, paDeg: 0, axisRatio: 1, centerPx: [0, 0] },
    alignment: { rotationDeg: 0, scale: 1 },
    tracer: 't',
    arms,
  });

describe('handStructureCurves', () => {
  it('adds the spur pass to the arms, each spur on its nearest arm, in the new radius', () => {
    const dir = mkdtempSync(join(tmpdir(), 'structure-'));
    mkdirSync(join(dir, 'spurs'));
    writeFileSync(join(dir, 'dust-x.json'), annotation([curve('arm', 0), curve('arm', Math.PI)]));
    // The spur file repeats the arms in another order; its parent must not be trusted.
    writeFileSync(
      join(dir, 'spurs', 'dust-x.json'),
      annotation([curve('arm', Math.PI), curve('arm', 0), curve('spur', 3, `arm-${Math.PI}`)]),
    );

    const curves = handStructureCurves(dir, 'x', 0.5);

    expect(curves.map((c) => [c.kind, c.parent])).toEqual([
      ['arm', null],
      ['arm', null],
      ['spur', 1],
    ]);
    expect(curves[0]!.nodes.at(-1)).toMatchObject({ radius: 0.3, width: 0.05 });
  });
});
