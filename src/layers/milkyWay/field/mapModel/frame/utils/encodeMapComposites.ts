import type { FieldFramePlan } from '../../../@types/FieldFramePlan';
import type { GalaxyFieldRenderTargets } from '../../../@types/GalaxyFieldRenderTargets';
import { drawFieldDustSharpen } from '../../../render/draw/drawFieldDustSharpen';
import { drawFieldStarPoints } from '../../../render/draw/drawFieldStarPoints';
import { fieldTargetOf } from '../../../utils/fieldTargetOf';
import type { MapEncodeRenderers } from '../@types/MapEncodeRenderers';
import type { MapState } from '../../@types/MapState';
import { mapDustLayerFor } from '../../utils/mapDustLayerFor';

/**
 * `encodeFieldComposites`, for Map: the field target is sharpened from the column map and the
 * star points drawn over it, with the uniforms `encodeMap` wrote for this view. Both are drawn
 * directly, so the full column does not dim them. `split` lets a caller end the pass and hand back
 * another on the same attachment, loaded, to time the parts apart. Returns the open pass.
 */
export function encodeMapComposites(
  pass: GPURenderPassEncoder,
  composite: (pass: GPURenderPassEncoder, view: GPUTextureView) => void,
  plan: FieldFramePlan,
  targets: GalaxyFieldRenderTargets,
  state: MapState,
  { field, map }: MapEncodeRenderers,
  /** false leaves the layer's field target unsharpened. */
  sharpen = true,
  split?: (part: 'starPoints' | 'rest') => GPURenderPassEncoder,
): GPURenderPassEncoder {
  if (!state.committed) throw new Error('encodeMapComposites: Map has not synced yet');
  const { input, model } = state.committed;
  const layer = mapDustLayerFor(model, map.column);
  for (const id of plan.composites) {
    const { view } = fieldTargetOf(targets, id);
    if (id === 'field' && sharpen) {
      drawFieldDustSharpen(pass, map.draw, field, layer, view);
      pass = split?.('starPoints') ?? pass;
      drawFieldStarPoints(pass, map.draw, field, layer, targets.screenPx, input.look.stars);
      pass = split?.('rest') ?? pass;
    } else composite(pass, view);
  }
  return pass;
}
