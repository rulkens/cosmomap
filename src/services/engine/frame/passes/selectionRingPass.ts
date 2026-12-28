import { drawSelectionRing } from '../../../gpu/renderers/selectionRing/render/draw/drawSelectionRing';
import { passDef } from '../passDef';
import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import { COSMO } from '../slabs';
import { selectionHaloOf } from '../../helpers/selectionHaloOf';
import { selectedRingOf } from '../../helpers/selectedRingOf';
import { sampledDepthOcclusion } from '../sampledDepthOcclusion';
import { overflowFade } from '../../../../utils/scene/overflowFade';
import { LABEL_STYLES } from '../../../../data/labels/labelStyles';

/**
 * per-galaxy selection halo overlay.
 *
 * Lives at the HEAD of the swap-target layers (drawn post-tone-map) so
 * labels composite OVER the ring — labels carry information that should stay
 * legible when they overlap the stroke.
 *
 * ## CPU-side ring
 *
 * The renderer is kind-agnostic: `selectedRingOf` hands it the centre, the radius in px and the
 * stroke, and the label director reads the same function so the leader meets the ring.
 *
 * ## Why one writeBuffer is fine
 *
 * This layer shares `state.gpu.selectionRingRenderer` — and its
 * `queue.writeBuffer`-backed camera + selection uniforms — with the NEAR0
 * `near0SelectionRingPass`.  A frame records both into one encoder with one
 * `queue.submit`, so if both drew, both draws would read the last-written
 * uniforms (the writeBuffer/submit race).  The two layers avoid that by
 * partitioning the halos by slab: this layer is
 * `enabled()`-true only for a COSMO-slab descriptor, the sibling only for
 * NEAR0.  Nothing selected, a star, or a structure leaves this layer disabled,
 * so its 16-byte selection + 80-byte camera upload fires only on frames where
 * a COSMO ring is actually visible.  See `near0SelectionRingPass`'s header for
 * the full race argument.
 */
export const selectionRingPass: ContentPass = passDef({
  name: 'selection-ring',

  drawRenderers: (state) => ({ selectionRingRenderer: state.gpu.selectionRingRenderer }),

  enabled({ state }) {
    if (state.gpu.selectionRingRenderer === null) return false;
    const row = state.selectionRows.select;
    // A row drives THIS ring iff its kind's ring is in the COSMO slab. The slab
    // test keeps this layer and the NEAR0 sibling from both firing on the same
    // frame — they share one renderer, and only one may write its uniforms per
    // frame (see `near0SelectionRingPass`).
    const halo = selectionHaloOf(row);
    return halo !== null && halo.slab === COSMO;
  },

  draw({ pass, view, sampledDepth, ctx, state, renderers: { selectionRingRenderer } }) {
    const ring = selectedRingOf(state, ctx);
    if (ring === null) return;
    const { worldPos, ringRadiusPx, strokePx, apparentRadiusPx } = ring;

    // The ring dissolves on the famous galaxy name's band, so ring, name and line go together.
    const alpha = overflowFade(
      2 * apparentRadiusPx,
      Math.min(...view.viewportPx),
      LABEL_STYLES.famousGalaxy.lift.radii,
    );
    if (alpha <= 0) return;

    drawSelectionRing(
      pass,
      selectionRingRenderer,
      view.vp,
      view.viewportPx,
      ctx.drawPxPerRad,
      { worldPos, ringRadiusPx, strokePx, alpha },
      // The ring has no per-subject weight, so handing this over IS the
      // verdict: it attenuates wherever the coverage says a body covers it.
      sampledDepthOcclusion(ctx, sampledDepth),
    );
  },
});
