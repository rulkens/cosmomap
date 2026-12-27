import { barShapeOfGuide } from '../../../src/layers/milkyWay/document/utils/invent/barShapeOfGuide';
import { bulgeShapeOfGuide } from '../../../src/layers/milkyWay/document/utils/invent/bulgeShapeOfGuide';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import type { GalaxySource } from '../../../src/layers/milkyWay/@types/galaxy/GalaxySource';
import { guideLightValues } from './guideLightValues';
import { writeMeasurements } from './writeMeasurements';

/**
 * A light guide as `<id>/measured/photoLight.json` and `centre.json`. Light is stated as shares of
 * the whole: the galaxy's own total comes from its magnitude.
 */
export function writeGuideMeasurements(
  dustDir: string,
  id: string,
  guide: GalaxyLightGuide,
  source: GalaxySource,
): { youngShare: number; gr: number; bulgeShare: number; barShare: number } {
  const value = (v: unknown, unit?: 'radians') => ({ value: v, source, ...(unit && { unit }) });
  const values = guideLightValues(guide);
  const { 'disc.gr': gr, 'disc.youngShare': youngShare } = values;
  const bulge = guide.bulge;
  const bar = guide.bar;
  const bulgeShare = bulge?.share ?? 0;
  const barShare = bar?.share ?? 0;
  writeMeasurements(dustDir, id, 'photoLight', {
    ...Object.fromEntries(Object.entries(values).map(([name, v]) => [name, value(v)])),
    'maps.edge': value({ radius: 1, beyond: 'fades' }),
    'disc.light': value(1 - bulgeShare - barShare),
  });

  const shape = bulge && bulgeShare > 0 ? bulgeShapeOfGuide(bulge.shells) : null;
  const body = bar ? barShapeOfGuide(bar) : null;
  writeMeasurements(dustDir, id, 'centre', {
    'bulge.light': value(bulgeShare),
    ...(shape && {
      'bulge.radius': value(shape.radius),
      'bulge.flattening': value(bulge!.flattening),
      'bulge.gr': value(shape.gr),
      'bulge.shells': value(shape.shells),
    }),
    'bar.light': value(barShare),
    ...(bar &&
      body && {
        'bar.length': value(bar.length),
        'bar.width': value(body.width * bar.length),
        'bar.height': value(body.height * bar.length),
        'bar.angle': value(bar.angle, 'radians'),
        'bar.gr': value(bar.gr ?? gr),
        'bar.blobs': value(body.blobs),
      }),
  });

  return { youngShare, gr, bulgeShare, barShare };
}
