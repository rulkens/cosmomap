import type { DiscProjection } from '../../../../../src/@types/galaxy/edit/DiscProjection';
import type { TraceImages } from '../../../@types/trace/TraceImages';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { selectDisc } from '../../state/document/selectDisc';
import { faceOnFrame } from './faceOnFrame';
import { skyFrame } from './skyFrame';

/** The left panel's mapping as it stands, in screen px at `scale` of them to a frame unit. */
export function skyProjectionOf(
  state: TraceRootState,
  images: TraceImages | null,
  scale: number,
): DiscProjection | null {
  const disc = selectDisc(state);
  if (!disc || !images) return null;
  const { alignment } = state.document.history.now;
  const frame = state.view.settings.faceOn
    ? faceOnFrame(1000, 1.25)
    : skyFrame(disc, alignment, images.width, images.height);
  return {
    wrap: null,
    toScreen: (angle, radius) => {
      const [x, y] = frame.toScreen(angle, radius);
      return [x * scale, y * scale];
    },
    fromScreen: (x, y, near) => frame.fromScreen(x / scale, y / scale, near),
  };
}
