import type { DiscMark } from '../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../src/@types/galaxy/edit/DiscProjection';
import type { TraceDispatch } from './TraceDispatch';
import type { TraceRootState } from './TraceRootState';

/** What the trace view's keys read and do. */
export type TraceSession = {
  readonly getState: () => TraceRootState;
  readonly dispatch: TraceDispatch;
  /** Where the pointer is, which the store does not hold. */
  readonly cursor: () => DiscMark | null;
  /** Ends a drag in hand. */
  readonly release: () => void;
  /** Puts a drag in hand back; false with none. */
  readonly cancel: () => boolean;
  /** The disc's place on the picture, which an arrow's screen step is taken on. */
  readonly projection: () => DiscProjection | null;
};
