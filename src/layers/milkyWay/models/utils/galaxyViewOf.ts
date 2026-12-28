import type { FrameView } from '../../../../@types/engine/frame/FrameView';
import type { GalaxyView } from '../@types/GalaxyView';
import { NEAR0, slabViewOf } from '../../../../services/engine/frame/slabs';
import { deriveGalaxyCamera } from './deriveGalaxyCamera';
import { milkyWayModelCached } from './milkyWayModelCached';
import { milkyWayInverseModelCached } from './milkyWayInverseModelCached';

/**
 * The Milky Way as one frame view sees it, for the encode and the composite alike. Slab is NEAR0,
 * not COSMO: COSMO's near plane (10 kpc) would slice the disc's ~9.5 kpc near edge mid-crossfade.
 */
export function galaxyViewOf(
  ctx: FrameView,
  fade: number,
  timestampWrites?: GalaxyView['timestampWrites'],
): GalaxyView {
  return {
    camera: deriveGalaxyCamera(ctx, milkyWayInverseModelCached()),
    viewProj: slabViewOf(ctx, NEAR0).vp,
    model: milkyWayModelCached(),
    pxPerRad: ctx.drawPxPerRad,
    canvasSizePx: [ctx.canvasSize.width, ctx.canvasSize.height],
    fade,
    targets: ctx.snapshot.renderTargets,
    timestampWrites,
  };
}
