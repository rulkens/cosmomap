import type { Ready } from '../../../../../@types/rendering/Ready';
import type { GalaxyFieldDef } from '../../@types/GalaxyFieldDef';
import type { MapViewRenderers } from '../../mapModel/@types/MapViewRenderers';
import type { FieldState } from '../../stages/@types/FieldState';
import { dustLayerFor } from '../../utils/dustLayerFor';
import { drawFieldDustSharpen } from '../../render/draw/drawFieldDustSharpen';
import { drawFieldStarPoints } from '../../render/draw/drawFieldStarPoints';
import type { FieldFramePlan } from '../../@types/FieldFramePlan';
import type { GalaxyFieldRenderTargets } from '../../@types/GalaxyFieldRenderTargets';
import { fieldTargetOf } from '../../utils/fieldTargetOf';

/**
 * the field's reduced-resolution targets folded into
 * an already-open HDR pass, one additive draw per `plan.composites` entry,
 * in order. The plan is the same value that gated the encode, so a target the
 * frame never cleared (last frame's content) is never summed into HDR.
 * With the map-read dust, the field target is sharpened from the column map on
 * the way, with the uniforms `encodeField` wrote for this view.
 *
 * `composite` draws one target's view: the caller picks the plain or the extincted upsample
 * (each target dimmed by the dust's full column as v1's glow is, spec R14, on top of the field's
 * own in-shader dust: the owner accepts the double count). Several draws per frame are legal
 * only because neither upsample writes a uniform that differs between them. A sharpened field
 * target and its star points are drawn directly, so the full column does not dim them.
 *
 * `split` lets a caller end the pass and hand back another on the same attachment, loaded, to
 * time the parts apart. Draw order is unchanged, so the picture is too. Returns the open pass.
 */
export function encodeFieldComposites(
  pass: GPURenderPassEncoder,
  composite: (pass: GPURenderPassEncoder, view: GPUTextureView) => void,
  plan: FieldFramePlan,
  targets: GalaxyFieldRenderTargets,
  state: FieldState,
  renderers: {
    readonly field: Ready<GalaxyFieldDef>;
    readonly map: MapViewRenderers | null;
  },
  /** false leaves the layer's field target unsharpened. */
  sharpen = true,
  split?: (part: 'starPoints' | 'rest') => GPURenderPassEncoder,
): GPURenderPassEncoder {
  const { map } = renderers;
  const layer =
    sharpen && map && state.committed ? dustLayerFor(state.committed, map.column) : null;
  for (const id of plan.composites) {
    const { view } = fieldTargetOf(targets, id);
    if (id === 'field' && layer) {
      drawFieldDustSharpen(pass, map!.draw, renderers.field, layer, view);
      // A layer to draw means a committed Map model, whose input carries the look.
      const { stars } = state.committed!.input.mapLook!;
      pass = split?.('starPoints') ?? pass;
      drawFieldStarPoints(pass, map!.draw, renderers.field, layer, targets.screenPx, stars);
      pass = split?.('rest') ?? pass;
    } else composite(pass, view);
  }
  return pass;
}
