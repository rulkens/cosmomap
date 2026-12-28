import { createGalaxyFieldModel } from '../subsystems/createGalaxyFieldModel';
import { createModelWorker } from '../../build/subsystems/createModelWorker';

/**
 * Task for the Milky Way field's CPU model: mixtures, HII shells, dust and DIG budgets, packs, ISM
 * arm forcing and fluid events. The first build is the ~140 ms phone freeze at `#focus=milkyWay`.
 * Stateful, so its row is pinned to worker 0: the graph lives in this module's scope.
 */
export const fieldModel = createModelWorker(createGalaxyFieldModel());
