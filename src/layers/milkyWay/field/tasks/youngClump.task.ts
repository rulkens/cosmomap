import type { YoungClumpField } from '../@types/YoungClumpField';
import { youngClumpField } from '../render/utils/youngClumpField';

/** The field the young light's clumping textures are baked from. */
export function youngClump(): YoungClumpField {
  return youngClumpField();
}
