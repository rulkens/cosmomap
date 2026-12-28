import { describe, expect, it } from 'vitest';
import { NEBULA_SOURCE_ROWS } from '../../../../src/layers/nebulae/sources/nebulaSourceRows';
import { nebulaeVisibility } from '../../../../src/layers/nebulae/visibility';
import { SCENE_ANCHORS } from '../../../../src/data/bodies/sceneAnchors';
import { distanceMpc } from '../../../../src/utils/math/distanceMpc';

const reaches = Object.values(nebulaeVisibility[0].bands).map(({ from, out }) => ({
  outMpc: out[1],
  at: SCENE_ANCHORS.find((anchor) => anchor.id === from)!.positionMpc,
}));

describe('nebula bands', () => {
  it('every nebula has a band', () => {
    expect(reaches).toHaveLength(NEBULA_SOURCE_ROWS.length);
  });

  // One target and one running mean serve the Layer, so two nebulae may never draw at once.
  it("no two nebulae's bands overlap", () => {
    reaches.forEach((a, i) => {
      for (const b of reaches.slice(i + 1)) {
        expect(distanceMpc(a.at, b.at)).toBeGreaterThan(a.outMpc + b.outMpc);
      }
    });
  });
});
