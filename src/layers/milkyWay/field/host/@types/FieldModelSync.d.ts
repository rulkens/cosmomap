import type { FieldSyncResult } from '../../stages/@types/FieldSyncResult';

/** One frame's sync of a model: what `syncField` settled, and what the host shows of it. */
export type FieldModelSync = FieldSyncResult & {
  /** Has all it samples, so it may plan and encode. */
  readonly drawable: boolean;
  /** The near-camera dust window has tiles left to bake. */
  readonly windowPending: boolean;
  readonly lightCount: number;
  /** Dust clouds placed; null for a model that places none. */
  readonly dustCount: number | null;
};
