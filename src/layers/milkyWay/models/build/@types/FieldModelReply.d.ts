import type { GalaxyFieldModel } from '../../field/@types/GalaxyFieldModel';

/**
 * A model worker's answer. `seq` numbers the reply, monotonic per worker; `changed` holds
 * the outputs that moved since the reply `base` named, or every output when `base` was not the
 * worker's last reply.
 */
export type FieldModelReply<Model = GalaxyFieldModel> = {
  readonly seq: number;
  readonly changed: Partial<Model>;
};
