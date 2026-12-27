import { describe, expect, it } from 'vitest';
import { NEBULA_SOURCE_ROWS } from '../../../../src/layers/nebulae/sources/nebulaSourceRows';
import { nebulaeVisibility } from '../../../../src/layers/nebulae/visibility';
import { SCENE_ANCHORS } from '../../../../src/data/bodies/sceneAnchors';
import { distanceMpc } from '../../../../src/utils/math/distanceMpc';

/** A nebula's place and the outer edge of the band measured from it. */
const reaches = NEBULA_SOURCE_ROWS.map(({ place }) => ({
  band: Object.values(nebulaeVisibility[0].bands).find((band) => band.from === place),
  at: SCENE_ANCHORS.find((anchor) => anchor.id === place)!.positionMpc,
}));

describe('nebula bands', () => {
  // One target and one running mean serve the Layer, so two nebulae may never draw at once.
  it("no two nebulae's bands overlap", () => {
    reaches.forEach((a, i) => {
      expect(a.band, `row ${i} has no band from its place`).toBeDefined();
      for (const b of reaches.slice(i + 1)) {
        expect(distanceMpc(a.at, b.at)).toBeGreaterThan(a.band!.out[1] + b.band!.out[1]);
      }
    });
  });
});
