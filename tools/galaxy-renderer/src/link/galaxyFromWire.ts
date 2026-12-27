import type { Galaxy } from '../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyMeasureName } from '../../../../src/layers/milkyWay/document/@types/GalaxyMeasureName';
import { GALAXY_MEASURES } from '../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { withCentrePart } from '../../../../src/layers/milkyWay/document/utils/centre/withCentrePart';

/** `galaxy` with a link's `g` written onto it; names it has no slider for come back in `ignored`. */
export function galaxyFromWire(
  galaxy: Galaxy,
  values: Readonly<Record<string, unknown>>,
): { readonly galaxy: Galaxy; readonly ignored: readonly string[] } {
  const ignored: string[] = [];
  let next = galaxy;
  // A part drawn onto a galaxy that had none needs its shapes before its values.
  for (const part of ['bulge', 'bar'] as const) {
    const sent = Object.keys(values).some((name) => name.startsWith(`${part}.`));
    if (sent && GALAXY_MEASURES[`${part}.light`].read(next) === null) {
      next = withCentrePart(next, part);
    }
  }
  for (const [name, value] of Object.entries(values)) {
    const write = GALAXY_MEASURES[name as GalaxyMeasureName]?.write;
    if (typeof value !== 'number' || (!write && name !== 'seed')) ignored.push(name);
    else next = write ? write(next, value) : { ...next, seed: value };
  }
  return { galaxy: next, ignored };
}
