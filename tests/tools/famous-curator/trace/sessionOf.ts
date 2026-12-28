import type { TraceSession } from '../../../../tools/famous-curator/@types/trace/TraceSession';
import type { TraceStore } from '../../../../tools/famous-curator/@types/trace/TraceStore';

/** A session over `store` with no pointer and no picture. */
export function sessionOf(store: TraceStore): TraceSession {
  return {
    getState: store.getState,
    dispatch: store.dispatch,
    cursor: () => null,
    release: () => {},
    cancel: () => false,
    projection: () => null,
  };
}
