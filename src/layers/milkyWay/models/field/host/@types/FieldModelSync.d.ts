import type { FieldSyncResult } from '../../stages/@types/FieldSyncResult';

/** One frame's sync of a model: what its sync settled, and whether it may plan and encode. */
export type FieldModelSync = FieldSyncResult & {
  /** Has all it samples. */
  readonly drawable: boolean;
};
