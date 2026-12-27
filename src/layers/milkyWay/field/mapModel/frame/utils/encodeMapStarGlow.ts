import type { FieldFramePlan } from '../../../@types/FieldFramePlan';
import type { GalaxyFieldRenderTargets } from '../../../@types/GalaxyFieldRenderTargets';
import { drawFieldStarPoints } from '../../../render/draw/drawFieldStarPoints';
import type { MapEncodeRenderers } from '../@types/MapEncodeRenderers';
import type { MapState } from '../../@types/MapState';
import { mapDustLayerFor } from '../../utils/mapDustLayerFor';

/**
 * The glow of the points `encodeMapComposites` draws, into an open bloom mip: their light above
 * `bloomAbove`.
 */
export function encodeMapStarGlow(
  pass: GPURenderPassEncoder,
  plan: FieldFramePlan,
  targets: GalaxyFieldRenderTargets,
  state: MapState,
  { field, map }: MapEncodeRenderers,
  bloomAbove: number,
  sharpen: boolean,
): void {
  if (!sharpen || !state.committed || !plan.composites.includes('field')) return;
  const { input, model } = state.committed;
  const layer = mapDustLayerFor(model, map.column);
  const { stars } = input.look;
  drawFieldStarPoints(pass, map.draw, field, layer, targets.screenPx, stars, bloomAbove);
}
