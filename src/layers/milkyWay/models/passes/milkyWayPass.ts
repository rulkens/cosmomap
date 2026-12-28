import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { MilkyWayRuntime } from '../../@types/MilkyWayRuntime';
import type { GalaxyFrame } from '../@types/GalaxyFrame';
import { passDef } from '../../../../services/engine/frame/passDef';
import { drawMilkyWayPick } from '../../picking/render/draw/drawMilkyWayPick';
import { drawUpsample } from '../../../../services/gpu/renderers/upsample/render/draw/drawUpsample';
import { drawExtinctedUpsample } from '../../../../services/gpu/renderers/upsample/render/draw/drawExtinctedUpsample';
import { extinctionInputOf } from '../../../../utils/rendering/extinctionInputOf';
import { EXTINCTION_TARGET_ID } from '../../../../data/rendering/extinctionTarget.constants';
import { isPickableUnderFocus } from '../../../../utils/structure/isPickableUnderFocus';
import { MILKY_WAY_CENTER_WORLD } from '../../../../data/milkyWay/galacticCenter';
import { deriveMilkyWayAlpha } from '../utils/deriveMilkyWayAlpha';
import { milkyWayDrawn } from '../utils/milkyWayDrawn';
import { galaxyViewOf } from '../utils/galaxyViewOf';

/**
 * Camera origin distance (Mpc) below which the impostor stops taking clicks —
 * the camera is inside the galaxy and its hit target has swallowed the view.
 *
 * The pick billboard is ONE disc sized from `MILKY_WAY_RADIUS_MPC` (17.5 kpc),
 * so its screen radius grows as the camera closes: by ~27 kpc it already spans
 * more than the viewport height and every click that isn't a star lands on the
 * Milky Way. Worse, the impostor is on NEAR0 and the cross-slab fold
 * (`frontmostPick`) is SLAB-ordered, not depth-ordered — so a NEAR0 hit beats
 * every COSMO galaxy and structure marker outright, and the backdrop's
 * "ultimate fallback" depth band (`lib/pickDepthBands.wesl`) only ranks it
 * within its own slab. Inside this distance the impostor is scenery you are
 * flying through, not a target, so pick reverts to the content in front of it.
 *
 * Eye-tuned by the user, not derived: this is where the disc's click target
 * stopped being useful in practice.
 */
const MILKY_WAY_PICK_MIN_DISTANCE_MPC = 0.0271;

/**
 * The active model's targets added into HDR, plus the disc's pick. Every glow lies behind all the
 * measured dust, so it takes the dust's full column (spec R14); where the dust drew no row it is
 * a plain additive upsample.
 *
 * Drawn FIRST in the (hdr, NEAR0) group, after the whole (hdr, COSMO) group: a model's dust
 * multiplies the cosmological accumulation, but not the near-field starfield in front of it.
 */
export function milkyWayPass(
  runtime: MilkyWayRuntime,
  planner: FrameContentPlanner<GalaxyFrame | null>,
): ContentPass<'milkyWayDisk'> {
  return passDef({
    name: 'milky-way',
    samples: [EXTINCTION_TARGET_ID],
    fade: 'milkyWayDisk',
    enabled: ({ ctx, state, fade }) => milkyWayDrawn(runtime, planner, state, ctx, fade) !== null,
    drawRenderers: () => ({
      extinctedUpsample: runtime.extinctedUpsampleRenderer,
      upsample: runtime.upsampleRenderer,
    }),
    pickRenderers: () => ({ pick: runtime.pickRenderer }),

    // Composed over the alpha, NOT over `enabled`: the impostor picks whatever
    // draws, so the disc stays clickable with nothing to composite. It is
    // narrower than the alpha; see `MILKY_WAY_PICK_MIN_DISTANCE_MPC` above.
    pickEnabled({ ctx, fade }) {
      if (deriveMilkyWayAlpha(ctx, fade, runtime.pickCode) === null) return false;
      if (!isPickableUnderFocus(MILKY_WAY_CENTER_WORLD, ctx.snapshot.focus)) return false;
      const camDistMpc = Math.hypot(ctx.drawCamPos[0], ctx.drawCamPos[1], ctx.drawCamPos[2]);
      return camDistMpc >= MILKY_WAY_PICK_MIN_DISTANCE_MPC;
    },

    draw({ pass, ctx, state, renderers: { extinctedUpsample, upsample }, sampled, fade }) {
      // Non-null: `enabled` declines a null value.
      const { frame, alpha } = milkyWayDrawn(runtime, planner, state, ctx, fade)!;
      const extinction = extinctionInputOf(
        sampled[EXTINCTION_TARGET_ID],
        state.settings.extinction,
      );
      frame.composite(pass, galaxyViewOf(ctx, alpha), (target) => {
        if (extinction === null) drawUpsample(pass, upsample, target);
        else drawExtinctedUpsample(pass, extinctedUpsample, target, extinction);
      });
    },

    // Pick aspect — stamps the single invisible pick billboard at the
    // galactic centre; self-binds its @group(0) pick camera like every other
    // pickable row. Visibility isn't re-checked here — `pickEnabled` above
    // already gates the pick program's call into this row.
    drawPick({ pass, view, ctx, renderers: { pick } }) {
      drawMilkyWayPick(pass, pick, {
        viewProj: view.vp,
        viewportPx: view.viewportPx,
        camPosWorld: view.camPos,
        pxPerRad: ctx.drawPxPerRad,
        pickCode: runtime.pickCode,
      });
    },
  });
}
