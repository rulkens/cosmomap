import type { NebulaView } from '../engine/NebulaView';
import type { UiSectionId } from './UiSectionId';

export type UiState = {
  readonly view: NebulaView;
  /** Bumped on every view button, so pressing the same one again moves the camera back. */
  readonly viewNonce: number;
  readonly autoRotate: boolean;
  readonly openSections: Readonly<Record<UiSectionId, boolean>>;
};
