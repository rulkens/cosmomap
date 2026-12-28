import { createGalaxyMapModel } from '../mapModel/createGalaxyMapModel';
import { createModelWorker } from '../subsystems/createModelWorker';

/** Task for Map's CPU model. Stateful like `fieldModel`, so pinned to worker 0. */
export const mapModel = createModelWorker(createGalaxyMapModel());
