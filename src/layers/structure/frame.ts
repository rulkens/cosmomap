/**
 * structureMarkersPlanner — decides, per view, which of one scale's structure markers
 * (rings and halos) that view draws, by running
 * `produceStructureMarkers` against the view's own eye; the result is the
 * descriptor list that scale's marker pass uploads and draws. Per view because sizing
 * and culling depend on where THIS eye is: a dome face and the canvas would
 * keep different lists. The list is handed on in
 * `store.all()` order, never sorted, filtered or deduped: ring pick indices
 * depend on it (`produceStructureMarkers`' header holds the contract).
 */

import type { FrameContentPlanner } from '../../@types/engine/frame/FrameContentPlanner';
import type { StructureMarkerDescriptor } from './markers/@types/StructureMarkerDescriptor';
import type { StructureRuntime } from './@types/StructureRuntime';
import type { StructureScale } from '../../@types/data/structure/StructureScale';
import type { StructureShowKey } from './markers/@types/StructureShowKey';
import { STRUCTURE_SHOW_KEYS } from './markers/data/structureShowKeys.constants';
import { produceStructureMarkers } from './markers/present/produceStructureMarkers';

export function structureMarkersPlanner(
  runtime: Pick<StructureRuntime, 'store' | 'pickCodes'>,
  scale: StructureScale,
): Extract<
  FrameContentPlanner<readonly StructureMarkerDescriptor[], StructureShowKey>,
  { scope: 'perView' }
> {
  const ringKey = STRUCTURE_SHOW_KEYS[scale];
  return {
    name: `structure-markers-${scale}`,
    scope: 'perView',
    fade: ringKey,
    plan: (view, state, _prev, fade) => ({
      value: produceStructureMarkers(runtime, state, view, fade),
      awake: false,
      settling: false,
      loading: false,
    }),
  };
}
