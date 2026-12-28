import type { SplatTargetId } from '../../../splats/@types/SplatTargetId';

/** The render-target row id a field target is allocated under; the rows and their readers share it. */
export function fieldTargetRowId(id: SplatTargetId | 'dustView'): string {
  return `mw-field-${id}`;
}
