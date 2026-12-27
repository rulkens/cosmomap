import type { NebulaListing } from '../plugin/NebulaListing';
import type { NebulaVolumeChoice } from '../engine/NebulaVolumeChoice';

export type NebulaState = {
  readonly listing: readonly NebulaListing[];
  readonly id: string | null;
  readonly choice: NebulaVolumeChoice;
  /** `<id>:<choice>` of the volume on screen, once it has landed. */
  readonly onScreen: string | null;
  readonly error: string | null;
  /** Counts the drafts baked this session, so a re-bake under the same name reloads. */
  readonly draftStamp: number;
};
