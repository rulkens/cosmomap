/**
 * Risk: an opened document draws at another size than its `Galaxy` states, hands Field a galaxy
 * to read, or Map none.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { fieldHostTuningOfDocument } from '../../../../../src/layers/milkyWay/document/utils/fieldHostTuningOfDocument';
import { createGalaxyMapModel } from '../../../../../src/layers/milkyWay/field/mapModel/createGalaxyMapModel';
import type { MapHostTuning } from '../../../../../src/layers/milkyWay/field/host/@types/MapHostTuning';
import { barredGalaxy } from '../barredGalaxy';

describe('fieldHostTuningOfDocument', () => {
  it('has Map draw the stated galaxy, at its size', () => {
    const tuning = fieldHostTuningOfDocument(barredGalaxy, DEFAULT_GALAXY_LOOK) as MapHostTuning;
    expect(tuning.model).toBe('map');

    const { galaxy, look } = tuning;
    const model = createGalaxyMapModel()({ galaxy, look, generated: null });
    const { meanAv, height } = barredGalaxy.dust;
    expect(model.dustNumbers).toMatchObject({ meanAv, height });
    expect(model.dust).toMatchObject({ dust: barredGalaxy.maps.dust, radiusKpc: 30 });
    expect(model.lightMap).not.toBeNull();
  });

  it('gives Field its own look and no galaxy to read', () => {
    const look = { ...DEFAULT_GALAXY_LOOK, model: 'field' as const };
    const tuning = fieldHostTuningOfDocument(barredGalaxy, look);
    expect(tuning.model).toBe('field');
    expect(tuning).not.toHaveProperty('galaxy');
  });
});
