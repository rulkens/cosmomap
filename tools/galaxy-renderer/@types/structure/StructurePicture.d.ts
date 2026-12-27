import type { DiscMark } from '../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../src/@types/galaxy/edit/DiscProjection';
import type { createStructureDrag } from '../../../../src/utils/galaxy/structure/edit/createStructureDrag';

/** What an action needs and the store cannot say: the pointer, the camera and the drag in hand. */
export type StructurePicture = {
  readonly cursor: () => DiscMark | null;
  readonly projection: () => DiscProjection | null;
  readonly drag: Pick<ReturnType<typeof createStructureDrag>, 'cancel' | 'release'>;
  readonly faceOn: () => void;
};
