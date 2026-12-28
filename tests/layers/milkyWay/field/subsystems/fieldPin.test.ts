/**
 * Field is frozen: for the same settings it draws what main drew at 51cfaf0ee. The numbers below
 * were computed by that commit's own code; a failure here means Field's picture moved.
 */
import { describe, expect, it } from 'vitest';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../src/data/milkyWay/milkyWayGalaxyParams';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../../../../../src/layers/milkyWay/field/mixture/utils/galaxyFieldMixture';
import { createModelWorker } from '../../../../../src/layers/milkyWay/field/subsystems/createModelWorker';
import { createGalaxyFieldModel } from '../../../../../src/layers/milkyWay/field/subsystems/createGalaxyFieldModel';
import { describeGalaxy } from '../../../../../src/services/engine/galaxyGenerator/shared/describeGalaxy';
import { normalizeGenerationSeed } from '../../../../../src/utils/galaxy/normalizeGenerationSeed';
import type { GalaxyFieldModel } from '../../../../../src/layers/milkyWay/field/@types/GalaxyFieldModel';
import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';

const typed = (type: string, shared: Partial<GalaxyParams['shared']> = {}): GalaxyParams => ({
  ...MILKY_WAY_GALAXY_PARAMS,
  type,
  shared: { ...MILKY_WAY_GALAXY_PARAMS.shared, seed: 7, ...shared },
});

const GALAXIES: Readonly<Record<string, GalaxyParams>> = {
  milkyWay: MILKY_WAY_GALAXY_PARAMS,
  spiral: typed('Sc', { armCount: 3 }),
  barred: typed('SBa', { armCount: 2 }),
  elliptical: typed('E5'),
  lenticular: typed('S0'),
  irregular: typed('Irr'),
};

/** A pack as its length and two sums, the second one order-sensitive. */
const digest = (pack: Float32Array): string => {
  let sum = 0;
  let weighted = 0;
  pack.forEach((value, i) => {
    sum += Math.asinh(value);
    weighted += Math.asinh(value) * (i % 97);
  });
  return `${pack.length} ${sum.toPrecision(5)} ${weighted.toPrecision(5)}`;
};

const PINNED: Readonly<Record<string, readonly [field: string, hii: string]>> = {
  milkyWay: ['133024 1583.5 77632', '21984 42666 2.0432e+6'],
  spiral: ['131280 1715.4 83615', '22048 43302 2.0655e+6'],
  barred: ['118512 1019.7 48238', '21424 42774 2.0480e+6'],
  elliptical: ['48 34.948 489.30', '15280 36702 1.7566e+6'],
  lenticular: ['104880 502.94 24992', '15280 36702 1.7566e+6'],
  irregular: ['104848 472.43 22820', '15280 36702 1.7566e+6'],
};

describe('the Field model', () => {
  it.each(Object.entries(GALAXIES))('%s packs what main packs', (name, params) => {
    const reply = createModelWorker(createGalaxyFieldModel())(
      {
        geometry: describeGalaxy(params),
        fieldTuning: DEFAULT_GALAXY_FIELD_TUNING,
        seed: normalizeGenerationSeed(params.shared.seed),
        extras: [],
        sigmaDerivTexels: 1,
        sigmaIntegTexels: 3,
        orientationViewWanted: false,
      },
      -1,
    );
    const { fieldPack, hiiPack } = reply.changed as GalaxyFieldModel;
    expect([digest(fieldPack.packed), digest(hiiPack.packed)]).toEqual(PINNED[name]);
  });
});
