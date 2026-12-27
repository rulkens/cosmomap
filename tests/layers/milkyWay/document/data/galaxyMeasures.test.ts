/**
 * Risk: a row reads one unit and writes another, or an edit drifts into a second value, so a
 * slider jumps on release or reset misses what it changed.
 */
import { describe, expect, it } from 'vitest';
import type { GalaxyMeasureName } from '../../../../../src/layers/milkyWay/document/@types/GalaxyMeasureName';
import type { ShapeValueName } from '../../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { SHAPE_DISTRIBUTIONS } from '../../../../../src/layers/milkyWay/document/data/shapeDistributions.constants';
import { barredGalaxy } from '../barredGalaxy';

const writable = Object.entries(GALAXY_MEASURES).filter(([, row]) => row.write !== null);

describe('GALAXY_MEASURES', () => {
  it.each(writable)('reads back what %s wrote', (_, { read, write }) => {
    const value = read(barredGalaxy)! * 1.25 + 0.01;
    expect(read(write!(barredGalaxy, value))).toBeCloseTo(value, 9);
  });

  it.each(writable)('changes only its own value and source when %s writes', (name, row) => {
    const after = row.write!(barredGalaxy, row.read(barredGalaxy)! * 1.25 + 0.01);
    const owned = name.startsWith('arms.')
      ? 'arms'
      : name.startsWith('disc.warp.')
        ? 'disc.warp'
        : name;
    const [part, key] = owned.split('.') as [keyof typeof after, string | undefined];
    const restored = {
      ...after,
      [part]:
        key === undefined
          ? barredGalaxy[part]
          : { ...(after[part] as object), [key]: (barredGalaxy[part] as never)[key] },
    };
    expect(restored).toEqual({ ...barredGalaxy, sources: after.sources });
    expect(after.maps).toBe(barredGalaxy.maps);
    expect(Object.keys(after.sources)).toEqual([owned]);
  });

  it('has a row, in the same unit, for every measured spread of a spiral', () => {
    const units: Partial<Record<ShapeValueName, string>> = {
      radiusKpc: 'kpc',
      'disc.scaleLength': 'kpc',
      'disc.height': 'kpc',
      'bulge.radius': 'kpc',
      'bulge.lightShare': 'ratio',
      'bar.length': 'kpc',
      'arms.pitch': '°',
      'arms.count': 'arms',
      'disc.warp.angle': '°',
      'disc.warp.twist': '°',
      'disc.youngShare': '%',
      'disc.gr': 'mag',
      'dust.meanAv': 'mag',
    };
    for (const name of Object.keys(SHAPE_DISTRIBUTIONS.Sb) as ShapeValueName[]) {
      if (name === 'globulars.count') continue;
      expect(GALAXY_MEASURES[name as GalaxyMeasureName].unit, name).toBe(units[name]);
    }
  });

  it('reads the arms off their curves and the scale length off the maps', () => {
    expect(GALAXY_MEASURES['arms.count'].read(barredGalaxy)).toBe(2);
    expect(GALAXY_MEASURES['arms.pitch'].read(barredGalaxy)).toBeCloseTo(20, 9);
    expect(GALAXY_MEASURES['arms.strength'].read(barredGalaxy)).toBeCloseTo(50, 9);
    // A quarter of 30 kpc; byte rounding costs a little.
    expect(GALAXY_MEASURES['disc.scaleLength'].read(barredGalaxy)).toBeCloseTo(7.5, 0);
  });

  it('hides the rows of a part the galaxy does not have', () => {
    const bare = {
      ...barredGalaxy,
      arms: [],
      bulge: { ...barredGalaxy.bulge, shells: [] },
      bar: { ...barredGalaxy.bar, blobs: [] },
    };
    for (const name of ['arms.pitch', 'bulge.light', 'bar.length'] as const) {
      expect(GALAXY_MEASURES[name].read(bare), name).toBeNull();
    }
  });
});
