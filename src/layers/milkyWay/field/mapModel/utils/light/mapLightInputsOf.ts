import type { Galaxy } from '../../../../@types/galaxy/Galaxy';
import type { MapLightInputs } from '../../@types/MapLightInputs';

export function mapLightInputsOf({ maps, disc, radiusKpc }: Galaxy): MapLightInputs {
  const { old, young, colour, lineLight, edge, regions } = maps;
  const { light, youngShare, gr } = disc;
  return {
    old,
    young,
    colour,
    lineLight,
    edge,
    regions,
    light,
    youngShare,
    gr,
    radiusKpc,
  };
}
