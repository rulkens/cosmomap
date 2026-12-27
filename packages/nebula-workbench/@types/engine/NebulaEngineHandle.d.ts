import type { NebulaLook } from '../../../../src/@types/data/nebula/NebulaLook';
import type { NebulaPost } from './NebulaPost';
import type { NebulaView } from './NebulaView';
import type { NebulaVolumeChoice } from './NebulaVolumeChoice';

export type NebulaEngineHandle = {
  /** Resolves when the volume is on the GPU; the old one draws until then. */
  readonly setVolume: (id: string, choice: NebulaVolumeChoice) => Promise<void>;
  readonly setLook: (look: NebulaLook) => void;
  readonly setPost: (post: NebulaPost) => void;
  readonly setView: (view: NebulaView) => void;
  readonly setAutoRotate: (on: boolean) => void;
  /** Width covered at the canvas's left edge, CSS px: the view centres in what is left. */
  readonly setInsetLeft: (px: number) => void;
  /** The image's rectangle on the canvas, CSS px, while the view is `sun`; else null. */
  readonly onImageRect: (listener: (rect: DOMRectReadOnly | null) => void) => () => void;
  readonly dispose: () => void;
};
