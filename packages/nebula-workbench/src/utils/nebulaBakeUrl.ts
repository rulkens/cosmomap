import type { NebulaVolumeChoice } from '../../@types/engine/NebulaVolumeChoice';

/** A file of the bake behind a volume: the draft's folder, or the full bake's cache. */
export function nebulaBakeUrl(id: string, choice: NebulaVolumeChoice, file: string): string {
  return `/api/nebula/${id}/${choice === 'draft' ? 'draft' : 'cache'}/${file}`;
}
