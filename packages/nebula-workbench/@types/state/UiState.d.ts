import type { NebulaView } from '../engine/NebulaView';
import type { UiSectionId } from './UiSectionId';

export type UiState = {
  readonly view: NebulaView;
  /** Bumped on every view button, so pressing the same one again moves the camera back. */
  readonly viewNonce: number;
  readonly autoRotate: boolean;
  /** The image is wanted over the canvas; it shows while the camera holds the sun view. */
  readonly compare: boolean;
  /** The wipe line's place across the image, 0 to 1. */
  readonly wipe: number;
  readonly openSections: Readonly<Record<UiSectionId, boolean>>;
};
