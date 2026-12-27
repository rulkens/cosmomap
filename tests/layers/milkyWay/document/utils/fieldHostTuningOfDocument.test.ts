/**
 * Risk: an opened document draws at another size than its `Galaxy` states, hands Field a galaxy
 * to read, or Map none.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_GALAXY_LOOK } from '../../../../../src/layers/milkyWay/document/data/defaultGalaxyLook.constants';
import { fieldHostTuningOfDocument } from '../../../../../src/layers/milkyWay/document/utils/fieldHostTuningOfDocument';
import { createGalaxyMapModel } from '../../../../../src/layers/milkyWay/field/mapModel/createGalaxyMapModel';
import { fieldMixtureInputOf } from '../../../../../src/layers/milkyWay/field/stages/utils/fieldMixtureInputOf';
import { unitsOfKpc } from '../../../../../src/utils/galaxy/unitsOfKpc';
import { barredGalaxy } from '../barredGalaxy';

describe('fieldHostTuningOfDocument', () => {
  it('has Map draw the stated galaxy, at its size', () => {
    const tuning = fieldHostTuningOfDocument(barredGalaxy, DEFAULT_GALAXY_LOOK);
    expect(tuning.model).toBe('map');
    expect(tuning.geometry.outerRadius).toBeCloseTo(unitsOfKpc(barredGalaxy.radiusKpc), 6);

    const model = createGalaxyMapModel()(fieldMixtureInputOf(tuning));
    const { meanAv, height } = barredGalaxy.dust;
    expect(model.mapDustNumbers).toMatchObject({ meanAv, height });
    expect(model.mapDust).toMatchObject({ dust: barredGalaxy.maps.dust, radiusKpc: 30 });
    expect(model.dustBudget).toBeNull();
    expect(model.lightMap).not.toBeNull();
  });

  it('gives Field its own look and no galaxy to read', () => {
    const look = { ...DEFAULT_GALAXY_LOOK, model: 'field' as const };
    const tuning = fieldHostTuningOfDocument(barredGalaxy, look);
    expect(tuning.galaxy).toBeNull();
  });
});
