import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { CentreGaussian } from '../@types/CentreGaussian';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import { barGaussians, bulgeGaussians } from './centreGaussians';

/** What the fit took out of the disc maps, from `centre.json` as it wrote it. */
export function fittedGaussians(fitted: GalaxyMeasurements): CentreGaussian[] {
  const part = <T>(key: string) =>
    Object.fromEntries(
      Object.entries(fitted)
        .filter(([name]) => name.startsWith(`${key}.`))
        .map(([name, measurement]) => [name.slice(key.length + 1), measurement.value]),
    ) as T;
  const bar = part<Galaxy['bar']>('bar');
  const bulge = part<Galaxy['bulge']>('bulge');
  return [
    ...(bar.light > 0 ? barGaussians(bar) : []),
    ...(bulge.light > 0 ? bulgeGaussians(bulge) : []),
  ];
}
