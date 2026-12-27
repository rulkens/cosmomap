import type { GalaxyMeasureName } from '../../../../../src/layers/milkyWay/document/@types/GalaxyMeasureName';
import type { GalaxyValueName } from '../../../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';

/** The value a slider writes, whose source and reset it shares; the warp's share one, as the arms'. */
export function valueNameOfMeasure(name: GalaxyMeasureName): GalaxyValueName {
  if (name.startsWith('arms.')) return 'arms';
  return (name.startsWith('disc.warp') ? 'disc.warp' : name) as GalaxyValueName;
}
