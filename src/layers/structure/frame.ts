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
import type { StructureShowKey } from './markers/@types/StructureShowKey';
import { produceStructureMarkers } from './markers/present/produceStructureMarkers';

export function structureMarkersPlanner(
  runtime: Pick<StructureRuntime, 'store' | 'pickCodes'>,
  showKey: StructureShowKey,
): Extract<
  FrameContentPlanner<readonly StructureMarkerDescriptor[], StructureShowKey>,
  { scope: 'perView' }
> {
  return {
    name: `structure-markers-${showKey.replace('Structure', '')}`,
    scope: 'perView',
    fade: showKey,
    plan: (view, state, _prev, fade) => ({
      value: produceStructureMarkers(runtime, state, view, fade),
      awake: false,
      settling: false,
      loading: false,
    }),
  };
}
