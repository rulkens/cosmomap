import { sameRequest } from '../../../../../utils/loading/sameRequest';
import type { MapWork } from '../@types/MapWork';

/**
 * What to show and what to build: the newest model whose column is there, else the last complete
 * one, while one build runs at a time and the next takes the newest values.
 */
export function nextMapWork({
  drawn,
  built,
  wanted,
  loading,
  failed,
}: {
  readonly drawn: MapWork | null;
  /** The last finished build, with the model that asked for it. */
  readonly built: MapWork | null;
  readonly wanted: MapWork;
  readonly loading: boolean;
  /** `wanted`'s own build gave up: it is shown without dust rather than never. */
  readonly failed: boolean;
}): { readonly draw: MapWork | null; readonly start: MapWork | null } {
  const ready = built !== null && sameRequest(built.request, wanted.request);
  if (wanted.request === null || ready || failed) return { draw: wanted, start: null };
  const landed = built !== null && !(drawn && sameRequest(drawn.request, built.request));
  return { draw: landed ? built : drawn, start: loading ? null : wanted };
}
