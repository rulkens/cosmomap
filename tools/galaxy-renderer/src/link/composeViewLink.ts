import type { ViewPose } from '../../@types/engine/ViewPose';
import type { ViewScreen } from '../../@types/link/ViewScreen';
import type { Invention } from '../../@types/link/Invention';
import { armsHash } from './armsHash';
import type { armsToWire } from './armsToWire';
import { diffWire } from './diffWire';
import { isPlainObject } from './isPlainObject';

const LINK_PARAMS = ['preset', 'new', 'h', 'view', 'size', 'compare'];

/**
 * The query and fragment that name this view. Params of `search` other than the link's own are
 * kept.
 */
export function composeViewLink(input: {
  readonly search: string;
  readonly preset: string | null;
  readonly invented?: Invention;
  /** `contentHash` of the preset file, so a link can tell that it has changed since. */
  readonly presetHash: string | null;
  /** `documentWireOf` the opened document and of what is shown now. */
  readonly base: object;
  readonly current: object;
  readonly camera: ViewPose;
  readonly screen: ViewScreen;
  readonly compare: boolean;
}): string {
  const { base, current, camera, screen } = input;
  const params = new URLSearchParams(input.search);
  for (const key of LINK_PARAMS) params.delete(key);
  if (input.preset) params.set('preset', input.preset);
  if (input.invented) params.set('new', JSON.stringify(input.invented));
  if (input.presetHash) params.set('h', input.presetHash);
  const { az, el, dist, target = [0, 0, 0] } = camera;
  params.set('view', [az, el, dist, ...target].join(','));
  params.set('size', `${screen.width}x${screen.height}@${screen.dpr}`);
  if (input.compare) params.set('compare', '1');
  const query = params
    .toString()
    .replace(/%(2F|3A|2C|40)/g, (code) => decodeURIComponent(code))
    .replace(/=(?=&|$)/g, '');
  // In the fragment, which is never sent to the server: Vite refuses a query past 16 KB.
  const set = diffWire(base, current);
  // Beside arm edits, what they were made over: see `applyLinkSet`.
  if (isPlainObject(set) && (set.a ?? set.m)) {
    set.ah = armsHash(base as ReturnType<typeof armsToWire>);
  }
  const fragment = isPlainObject(set)
    ? `#${new URLSearchParams({ set: JSON.stringify(set) })}`
    : '';
  return `?${query}${fragment}`;
}
