/**
 * Risk: a knob comes back from a document in another unit or from the wrong value, so Field and
 * Sprites draw a different galaxy than the preset did.
 */
import { describe, expect, it } from 'vitest';
import { indexedCurves } from '../../../../../src/utils/galaxy/structure/curves/indexedCurves';
import type { GalaxySharedParams } from '../../../../../src/@types/galaxy/GalaxySharedParams';
import { MILKY_WAY_GALAXY_PARAMS } from '../../../../../src/data/milkyWay/milkyWayGalaxyParams';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { OldModelRecipe } from '../../../../../src/layers/milkyWay/document/@types/look/OldModelRecipe';
import { fieldParamsOf } from '../../../../../src/layers/milkyWay/document/utils/fieldParamsOf';
import { shapeRealOf } from '../../../../../src/layers/milkyWay/document/utils/shape/shapeRealOf';
import { barredGalaxy } from '../barredGalaxy';

type Knobs = Required<
  Pick<
    GalaxySharedParams,
    | 'radius'
    | 'bulgeSize'
    | 'barStrength'
    | 'diskThickness'
    | 'diskScaleLenFrac'
    | 'warpStrength'
    | 'warpTwist'
    | 'warpStart'
    | 'barAngleDeg'
    | 'seed'
  >
>;

const legacy = MILKY_WAY_GALAXY_PARAMS.legacy as Parameters<typeof fieldParamsOf>[2];

/** The galaxy those knobs draw, its lengths as shares of the radius. */
function galaxyOf(type: string, knobs: Knobs): Galaxy {
  const radiusKpc = shapeRealOf('radiusKpc', knobs.radius, 0);
  const share = (name: 'bulge.radius' | 'bar.length' | 'disc.height', knob: number) =>
    shapeRealOf(name, knob, radiusKpc) / radiusKpc;
  return {
    ...barredGalaxy,
    hubbleType: type,
    seed: knobs.seed,
    radiusKpc,
    disc: {
      ...barredGalaxy.disc,
      height: share('disc.height', knobs.diskThickness),
      // The edge rises 0.4 of the strength, as `warpHeight` draws it.
      warp: { height: 0.4 * knobs.warpStrength, start: knobs.warpStart, twist: knobs.warpTwist },
    },
    bulge: { ...barredGalaxy.bulge, radius: share('bulge.radius', knobs.bulgeSize) },
    bar: {
      ...barredGalaxy.bar,
      length: share('bar.length', knobs.barStrength),
      angle: (knobs.barAngleDeg * Math.PI) / 180,
    },
  };
}

const recipeOf = (scaleLength: number): OldModelRecipe => ({
  arms: { kind: 'curves' },
  bulgeFalloff: 0.5,
  irregularity: 0.6,
  youngStars: 0.5,
  metallicity: 0.56,
  scaleLength,
});

/** The ten main presets: type, radius, bulgeSize, barStrength, diskThickness, scale, warpStrength. */
const PRESETS: readonly [string, string, ...number[]][] = [
  ['ic5332', 'Sc', 0.666, 0.862, 0.6, 0.65, 0.381, 0.0433],
  ['m51', 'Sb', 0.852, 0.609, 0.6, 0.53, 0.361, 0.2753],
  ['ngc0628', 'Sc', 1.2, 0.373, 0.6, 0.65, 0.242, 0.0433],
  ['ngc1300', 'SBb', 1.43, 0.167, 0.709, 0.53, 0.364, 0.0433],
  ['ngc1365', 'SBb', 2.56, 0.269, 0.658, 0.528, 0.307, 0.0433],
  ['ngc3351', 'SBb', 0.846, 0.308, 0.593, 0.53, 0.321, 0.0433],
  ['ngc4254', 'Sc', 0.834, 0.476, 0.6, 0.65, 0.118, 0.0433],
  ['ngc4321', 'Sb', 1.71, 0.271, 0.433, 0.531, 0.264, 0.0433],
  ['ngc4535', 'Sc', 1.51, 0.0662, 0.296, 0.65, 0.295, 0.0433],
  ['ngc5248', 'Sb', 1.03, 0.26, 0.327, 0.53, 0.236, 0.0433],
];

describe('fieldParamsOf', () => {
  it.each(PRESETS)("gives back %s's knobs", (_, type, ...values) => {
    const [radius, bulgeSize, barStrength, diskThickness, diskScaleLenFrac, warpStrength] = values;
    const knobs = {
      radius: radius!,
      bulgeSize: bulgeSize!,
      barStrength: barStrength!,
      diskThickness: diskThickness!,
      diskScaleLenFrac: diskScaleLenFrac!,
      warpStrength: warpStrength!,
      warpTwist: -0.15,
      warpStart: 0.7,
      barAngleDeg: 0,
      seed: 1,
    };
    const galaxy = galaxyOf(type as string, knobs);
    const { shared } = fieldParamsOf(galaxy, recipeOf(knobs.diskScaleLenFrac), legacy);
    for (const [key, value] of Object.entries(knobs)) {
      expect(shared[key as keyof Knobs], key).toBeCloseTo(value, 6);
    }
    expect(shared.tracedCurves).toBe(indexedCurves(galaxy.arms));
  });

  it("gives back the shipped Milky Way's knobs, value for value", () => {
    const mw = MILKY_WAY_GALAXY_PARAMS.shared;
    const recipe: OldModelRecipe = {
      arms: {
        kind: 'spiral',
        armCount: mw.armCount!,
        armWinding: mw.armWinding!,
        armFalloff: mw.armFalloff!,
        armEdgeVar: mw.armEdgeVar!,
        armClump: mw.armClump!,
        armWave: mw.armWave!,
        armStart: mw.armStart!,
        armAges: mw.armAges!,
        asymSeed: 0,
        clumpSeed: 0,
        waveSeed: 0,
      },
      bulgeFalloff: mw.bulgeFalloff!,
      irregularity: mw.irregularity!,
      youngStars: mw.youngStars!,
      metallicity: mw.metallicity!,
      scaleLength: mw.diskScaleLenFrac!,
    };
    const galaxy = galaxyOf(MILKY_WAY_GALAXY_PARAMS.type, mw as Knobs);
    const out = fieldParamsOf(galaxy, recipe, legacy);
    expect(out.type).toBe('SBb');
    expect(out.legacy).toEqual(MILKY_WAY_GALAXY_PARAMS.legacy);
    expect(out.shared.tracedCurves).toBeUndefined();
    for (const [key, value] of Object.entries(mw)) {
      const back = out.shared[key as keyof GalaxySharedParams];
      if (typeof value === 'number') expect(back, key).toBeCloseTo(value, 9);
      else expect(back, key).toEqual(value);
    }
  });
});
