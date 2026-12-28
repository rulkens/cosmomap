import { describe, expect, it } from 'vitest';
import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import { scoreTraceTallies } from '../../../../tools/utils/galaxyStructure/scoreTraceTallies';
import { tallyGalaxyTrace } from '../../../../tools/utils/galaxyStructure/tallyGalaxyTrace';

/** A straight radial arm, so lengths are radius differences. */
function arm(
  angle: number,
  from: number,
  to: number,
  width: (r: number) => number = () => 0.05,
  unsureFrom = Infinity,
): GalaxyArmCurve {
  return {
    id: `arm-${angle}-${from}`,
    look: null,
    kind: 'arm',
    parent: null,
    significance: 1,
    nodes: Array.from({ length: 11 }, (_, i) => {
      const radius = from + ((to - from) * i) / 10;
      const unsure = radius >= unsureFrom - 1e-9 ? { unsure: true as const } : {};
      return { angle, radius, width: width(radius), contrast: 1, ...unsure };
    }),
  };
}

describe('tallyGalaxyTrace', () => {
  it('counts unsure length neither as found nor as false', () => {
    const truth = [arm(0, 0.2, 1.0, undefined, 0.6)];
    const tally = tallyGalaxyTrace([arm(0, 0.2, 1.0), arm(2, 0.2, 0.4)], truth);
    expect(tally.clearLength).toBeCloseTo(0.4, 2);
    expect(tally.foundLength).toBeCloseTo(0.4, 2);
    expect(tally.falseLength).toBeCloseTo(0.2, 2);
    // True length runs past 0.6 only by the match tolerance, not to the arm's end.
    expect(tally.trueLength).toBeCloseTo(0.43, 1);
  });

  it('scores width bias and how the width follows along the arm', () => {
    const truth = [arm(0, 0.2, 0.8, (r) => 0.02 + r / 10)];
    const score = scoreTraceTallies([
      tallyGalaxyTrace([arm(0, 0.2, 0.8, (r) => 0.03 + r / 10)], truth),
    ]);
    expect(score.armFound).toBeCloseTo(1, 3);
    expect(score.armFalse).toBe(0);
    expect(score.widthBias).toBeCloseTo(0.01, 3);
    expect(score.widthCorrelation).toBeCloseTo(1, 3);
  });
});
