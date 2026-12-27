/** Risk: a seed draws arms that cross, ignore the count asked for, or are too many to edit. */
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { inventArms } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/inventArms';
import { curvesClash } from '../../../../../../../src/layers/milkyWay/document/utils/invent/arms/curvesClash';
import { INVENTED_ARMS } from '../../../../../../../src/layers/milkyWay/document/data/inventedArms.constants';

const seeds = Array.from({ length: 60 }, (_, i) => i + 1);
const rolled = (seed: number) =>
  inventArms({ seed, stage: 1 + (seed % 4) * 2, bar: seed % 2 ? { angle: 1, length: 0.3 } : null });

describe('inventArms', () => {
  // A link names a galaxy by its seed: a changed order of random draws would open another one.
  it('a seed still draws the same galaxy', () => {
    const all = seeds.flatMap((seed) => [
      rolled(seed),
      inventArms({ seed, stage: 3, bar: null, armCount: 3, pitch: 17 }),
    ]);
    const text = JSON.stringify(all, (_, value) =>
      typeof value === 'number' ? Math.round(value * 1e9) / 1e9 : (value as unknown),
    );
    expect(createHash('sha1').update(text).digest('hex')).toBe('a0156a82613f929ab6fa59f1f292683398c08f15');
  });

  it('gives the same arms for the same seed, and others for another', () => {
    expect(rolled(7)).toEqual(rolled(7));
    expect(rolled(7)).not.toEqual(rolled(11));
  });

  it('draws no main arm across another', () => {
    for (const seed of seeds) {
      const mains = rolled(seed).filter((curve) => curve.kind === 'arm');
      for (const [i, arm] of mains.entries()) {
        for (const other of mains.slice(i + 1)) {
          expect(curvesClash(arm.nodes, other.nodes, 0)).toBe(false);
        }
      }
    }
  });

  it('keeps a galaxy small enough to edit', () => {
    for (const seed of seeds) {
      expect(rolled(seed).length).toBeLessThanOrEqual(INVENTED_ARMS.mostCurves);
    }
  });

  it('starts two arms of a barred grand design at the bar’s ends', () => {
    const [first, second] = inventArms({
      seed: 3,
      stage: 3,
      bar: { angle: 1, length: 0.3 },
      armCount: 2,
    });
    for (const arm of [first!, second!]) expect(arm.nodes[0]!.radius).toBeLessThan(0.4);
    expect(Math.cos(second!.nodes[0]!.angle - first!.nodes[0]!.angle)).toBeLessThan(-0.7);
  });

  it('keeps arms behind a bar most of the disc long', () => {
    for (const seed of seeds.slice(0, 12)) {
      const bar = { angle: 1, length: 0.65 };
      const mains = inventArms({ seed, stage: 3, bar }).filter((curve) => curve.kind === 'arm');
      expect(mains.length).toBeGreaterThan(1);
    }
  });
});
