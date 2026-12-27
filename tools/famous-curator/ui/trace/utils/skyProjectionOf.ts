import type { DiscProjection } from '../../../../../src/@types/galaxy/edit/DiscProjection';
import type { TraceImages } from '../../../@types/trace/TraceImages';
import type { TraceRootState } from '../../../@types/trace/TraceRootState';
import { selectDisc } from '../../state/document/selectDisc';
import { faceOnFrame } from './faceOnFrame';
import { skyFrame } from './skyFrame';

/** The left panel's mapping, as it stands. */
export function skyProjectionOf(
  state: TraceRootState,
  images: TraceImages | null,
): DiscProjection | null {
  const disc = selectDisc(state);
  if (!disc || !images) return null;
  const { alignment } = state.document.history.now;
  return state.view.settings.faceOn
    ? faceOnFrame(1000, 1.25)
    : skyFrame(disc, alignment, images.width, images.height);
}
