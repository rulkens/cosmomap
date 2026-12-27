import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { GalaxyFieldRenderTargets } from '../../@types/GalaxyFieldRenderTargets';
import type { Ready } from '../../../../../@types/rendering/Ready';
import type { MapViewRenderers } from '../../mapModel/@types/MapViewRenderers';
import type { FieldState } from '../../stages/@types/FieldState';
import { drawFieldStarPoints } from '../../render/draw/drawFieldStarPoints';
import { dustLayerFor } from '../../utils/dustLayerFor';

/**
 * The glow of the points `encodeFieldComposites` draws, into an open bloom mip: their light above
 * `bloomAbove`.
 */
export function encodeFieldStarGlow(
  pass: GPURenderPassEncoder,
  plan: FieldFramePlan,
  targets: GalaxyFieldRenderTargets,
  state: FieldState,
  renderers: {
    readonly field: Ready<GalaxyFieldDef>;
    readonly map: MapViewRenderers | null;
  },
  bloomAbove: number,
  sharpen: boolean,
): void {
  const { map } = renderers;
  if (!sharpen || !map || !state.committed || !plan.composites.includes('field')) return;
  const layer = dustLayerFor(state.committed, map.column);
  if (!layer) return;
  const { stars } = state.committed.input.mapLook!;
  const { field } = renderers;
  drawFieldStarPoints(pass, map.draw, field, layer, targets.screenPx, stars, bloomAbove);
}
