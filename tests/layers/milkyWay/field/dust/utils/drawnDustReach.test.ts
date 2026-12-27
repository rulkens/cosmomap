import { describe, expect, it } from 'vitest';
import { drawnDustReach } from '../../../../../../src/layers/milkyWay/field/dust/utils/drawnDustReach';
import type { FieldDustLayer } from '../../../../../../src/layers/milkyWay/field/render/@types/FieldDustLayer';

describe('drawnDustReach', () => {
  it('spans the map-read layer, whose dust lies far past the splats', () => {
    const layer = { values: { rMax: 12 } } as FieldDustLayer;
    expect(drawnDustReach(4.14, layer)).toBe(12);
    expect(drawnDustReach(4.14, null)).toBe(4.14);
  });
});
