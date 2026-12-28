import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import { passDef } from '../../../../services/engine/frame/passDef';
import { drawStructureMarkerPick } from './draw/drawStructureMarkerPick';
import { drawStructureMarkers } from './draw/drawStructureMarkers';
import type { StructureMarkersPassSpec } from '../@types/StructureMarkersPassSpec';
import type { StructureShowKey } from '../@types/StructureShowKey';
import { STRUCTURE_SHOW_KEYS } from '../data/structureShowKeys.constants';

/**
 * createStructureMarkersPass — shared factory behind the cosmic and Milky Way
 * marker passes: halo + ring draws into the hdr layer for one scale's structure
 * categories, plus their ring pick. The slabs differ only in which categories (scale)
 * gate the pass and which renderer handle it drives.
 */
export function createStructureMarkersPass(
  spec: StructureMarkersPassSpec,
): ContentPass<StructureShowKey> {
  const { renderer, planner, batch } = spec;
  const live = (fade: Readonly<Record<string, number>>) => Object.values(fade).some((v) => v !== 0);

  return passDef({
    name: spec.name,
    fade: STRUCTURE_SHOW_KEYS[spec.scale],

    drawRenderers: () => ({ markers: renderer }),

    pickRenderers: () => ({ markers: renderer }),

    enabled({ ctx, fade }) {
      // Value before plan: the group must empty from the handed value alone, without reading
      // this frame's plans. The PLANNED list, never the renderer's marker count: `draw` uploads
      // the instances.
      if (!live(fade)) return false;
      return ctx.snapshot.plans.get(planner, ctx).length > 0;
    },

    // The pick program derives its own frame context, which no plan row has filled, so the
    // pick gate reads the instances the last drawn frame uploaded. Invisible => unpickable.
    pickEnabled({ fade }) {
      if (batch.total === 0) return false;
      return live(fade);
    },

    // Uploads THIS view's planned markers: one instance buffer is correct only because a
    // `perView` section is its own submit (`renderFrame`'s view-identity batching). The
    // renderer rebases on the eye it packed; pick reuses those instances through the same
    // rebase, so draw and pick cannot diverge.
    draw({ pass, view, ctx, renderers: { markers } }) {
      drawStructureMarkers(
        pass,
        markers,
        batch,
        ctx.snapshot.plans.get(planner, ctx),
        view.camPos,
        view.slab.vp,
        view.viewportPx,
        ctx.drawPxPerRad,
      );
    },

    // One ring-pick draw per category; the renderer ORs each category's `sourceCode` into
    // the packed identity via its own @group(2).
    drawPick({ pass, view, ctx, renderers: { markers } }) {
      drawStructureMarkerPick(
        pass,
        markers,
        batch,
        view.slab.vp,
        view.viewportPx,
        ctx.drawPxPerRad,
      );
    },
  });
}
