import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';

/** The fitted bar's sizes restated as the owner's, so no published length replaces them. */
export function approvedBar(centre: GalaxyMeasurements, file: string): GalaxyMeasurements {
  const source = { kind: 'edited', from: `the automatic outline, approved in ${file}` } as const;
  return Object.fromEntries(
    (['bar.length', 'bar.width', 'bar.height', 'bar.angle'] as const).map((name) => [
      name,
      { ...centre[name]!, source },
    ]),
  );
}
