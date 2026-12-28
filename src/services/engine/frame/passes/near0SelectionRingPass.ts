import { drawSelectionRing } from '../../../gpu/renderers/selectionRing/render/draw/drawSelectionRing';
import { passDef } from '../passDef';
import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import { NEAR0 } from '../slabs';
import { selectionHaloOf } from '../../helpers/selectionHaloOf';
import { sceneOccluderBodies } from '../sceneOccluderBodies';
import { selectedRingOf } from '../../helpers/selectedRingOf';
import { overflowFade } from '../../../../utils/scene/overflowFade';
import { LABEL_STYLES } from '../../../../data/labels/labelStyles';
import { rebaseViewProj } from '../../../../utils/camera/projection/rebaseViewProj';
import { near0OverlayClipScale } from '../near0OverlayClipScale';
import { near0OverlayVpF32 } from '../near0OverlayVpF32';
import { clampVec3Length } from '../../../../utils/math/clampVec3Length';
import { NEAR0_FAR_CLAMP_FRACTION } from '../../../../utils/camera/frustum/foregroundFrustum';
import { subjectOccludedByBodies } from '../../../../utils/occlusion/subjectOccludedByBodies';
import { sampledDepthOcclusion } from '../sampledDepthOcclusion';
import { pinInsideNearPlane } from '../../../../utils/camera/projection/pinInsideNearPlane';

/**
 * the selection halo for a picked NEAR0-slab thing
 * (today: a survey star), drawn OVER onto the swap chain post-tone-map.
 *
 * ## Why a NEAR0 sibling to `selectionRingPass`, and why they partition by slab
 *
 * The COSMO `selectionRingPass` and this layer feed the SAME
 * `state.gpu.selectionRingRenderer` and read the SAME `selectionHaloOf` —
 * the difference is the slab their ring projects through. A picked galaxy sits
 * at Mpc scale and rings cleanly in COSMO, whose fixed 10 kpc near plane a
 * parsec-scale star anchor would fall inside of; a picked star sits at
 * AU-to-parsec scale and rings cleanly in NEAR0, whose adaptive far plane a
 * 100 Mpc galaxy falls outside of.
 *
 * Each layer therefore gates on its OWN slab: this one draws only halos tagged
 * `slab === NEAR0`, the COSMO sibling only `slab === COSMO`. Each kind's
 * `focus.ring` stamps that affiliation (star → NEAR0; galaxy/Milky-Way →
 * COSMO). That partition is load-bearing, not cosmetic. Both layers share one
 * renderer whose `draw` calls `queue.writeBuffer` on a shared camera + selection
 * uniform buffer, and the whole frame records into ONE command encoder with ONE
 * `queue.submit`. Under WebGPU's queue timeline every `writeBuffer` is applied
 * before the submit runs, so if both layers drew in a frame, BOTH recorded draws
 * would read the LAST-written uniforms — the NEAR0 rebased view-projection —
 * and the COSMO galaxy, now outside NEAR0's far plane, would clip away and its
 * halo vanish. This is the documented "writeBuffer/submit race" landmine. The
 * tempting alternative — gate both layers identically and rely on each
 * wrong-slab draw self-clipping against its frustum — assumes per-draw uniforms;
 * with a shared buffer the last write wins for both draws, so it fails exactly
 * when a galaxy or the Milky Way is selected. Partitioning by slab makes exactly
 * one layer enabled per frame, so exactly one `writeBuffer` lands and the race
 * is gone by construction.
 *
 * ## The f64 rebase seam — why `view.slab.vp` + a camera-relative centre
 *
 * A star anchor is a parsec-scale coordinate (~1.3×10⁻⁶ Mpc) and, during the
 * final approach, the NEAR0 vp's view translation is the same tiny magnitude:
 * their f32 subtraction cancels catastrophically, hopping the ring centre by
 * pixels. Like `starPointsPass`, this layer rebases both operands into a
 * camera-relative frame in f64 BEFORE narrowing: `rebaseViewProj(view.slab.vp,
 * view.camPos)` folds the eye offset into the vp (zeroing the large view
 * translation), and the ring centre is re-expressed as `worldPos − view.camPos`
 * (a small camera-relative vector). The COSMO sibling passes an ABSOLUTE
 * position + `view.vp`; NEAR0 passes the rebased pair. The renderer is reused
 * UNCHANGED — only what this layer hands it changes.
 *
 * ## CPU-side ring
 *
 * `selectedRingOf` sizes the ring and re-resolves a moving body's live position, for this pass,
 * the COSMO sibling and the label director alike.
 */
export const near0SelectionRingPass: ContentPass = passDef({
  name: 'near0-selection-ring',

  drawRenderers: (state) => ({ selectionRingRenderer: state.gpu.selectionRingRenderer }),

  enabled({ state }) {
    if (state.gpu.selectionRingRenderer === null) return false;
    const row = state.selectionRows.select;
    // A row drives THIS ring iff its kind's ring is in the NEAR0 slab. The slab
    // test is the whole point (see the module header): it keeps this layer and
    // the COSMO sibling from both writing the shared renderer's uniforms in one
    // frame.
    const halo = selectionHaloOf(row);
    return halo !== null && halo.slab === NEAR0;
  },

  draw({ pass, view, sampledDepth, ctx, state, renderers: { selectionRingRenderer } }) {
    const ring = selectedRingOf(state, ctx);
    if (ring === null) return;
    const { worldPos: centreWorld, ringRadiusPx, strokePx, apparentRadiusPx } = ring;

    // Re-express the ring centre as a small camera-relative vector in f64
    // BEFORE the renderer narrows to f32 — see the module header's rebase seam.
    // `view.camPos` is the origin-relative eye, the frame `view.slab.vp` and the
    // star anchor are built in, so this subtraction zeroes the view translation
    // `rebaseViewProj` folds into the vp.
    const centre: Vec3 = [
      centreWorld[0] - view.camPos[0],
      centreWorld[1] - view.camPos[1],
      centreWorld[2] - view.camPos[2],
    ];

    // The ring dissolves on its caption's band (`overflowFade`), so ring, name and
    // leader line go together. At zero, skip the draw entirely.
    const alpha = overflowFade(
      2 * apparentRadiusPx,
      Math.min(...view.viewportPx),
      LABEL_STYLES.caption.lift.radii,
    );
    if (alpha <= 0) return;

    // Fold the eye offset into the vp so it pairs with the camera-relative
    // centre, then rescale to clip metres (`near0OverlayVpF32`) and narrow HERE,
    // at the GPU-upload boundary: the rescale is this pass's own because the
    // ring renderer is shared with the COSMO sibling, which must not carry it.
    const clipScale = near0OverlayClipScale(view.slab.near);
    const rebasedVp = near0OverlayVpF32(rebaseViewProj(view.slab.vp, view.camPos), clipScale);

    // Keep the centre between the slab's planes — BOTH can be crossed. The
    // adaptive far plane (`max(orbit·100, 3e-11)` Mpc, `foregroundFrustum`)
    // drops below a pinned anchor when the orbit target is much nearer; the
    // near plane is FLOORED at `MIN_NEAR_MPC`. One
    // clip z/w serves all six quad vertices, so outside either plane the whole
    // primitive is discarded and the halo vanishes rather than clips. Scaling
    // the centre is exactly screen-preserving (`clampVec3Length`'s header), the
    // px radius rides `w` and divides it back out, and this OVER-blended pass
    // never depth-tests — so only depth moves.
    const clampedCentre = pinInsideNearPlane(
      clampVec3Length(centre, view.slab.far * NEAR0_FAR_CLAMP_FRACTION),
      rebasedVp,
      view.slab.near * clipScale,
    );

    // The per-pixel occlusion variant is selected by HANDING the renderer the
    // scene joint, so the depth verdict is made here: only a ring whose subject
    // an opaque body actually hides gets attenuated. `sampledDepthOcclusion` is
    // undefined until the body pass has written this frame's `foreground:0`
    // (else the colour is stale and would blank the whole ring), and being the
    // first conjunct it keeps the body partition off those frames entirely.
    const scene = sampledDepthOcclusion(ctx, sampledDepth);
    const occluded =
      scene !== undefined &&
      subjectOccludedByBodies({
        subjectMpc: centreWorld,
        camPosMpc: view.camPos,
        bodies: sceneOccluderBodies(state, ctx),
      });

    drawSelectionRing(
      pass,
      selectionRingRenderer,
      rebasedVp,
      view.viewportPx,
      ctx.drawPxPerRad,
      { worldPos: clampedCentre, ringRadiusPx, strokePx, alpha },
      occluded ? scene : undefined,
    );
  },
});
