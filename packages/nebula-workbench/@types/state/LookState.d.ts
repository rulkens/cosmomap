import type { NebulaLook } from '../../../../src/@types/data/nebula/NebulaLook';

export type LookState = {
  readonly edited: NebulaLook | null;
  /** What `look.json` holds. */
  readonly saved: NebulaLook | null;
  /** True from a save until the next edit. */
  readonly justSaved: boolean;
  readonly error: string | null;
};
