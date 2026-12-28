import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { FrameContentPlanner } from '../../../../@types/engine/frame/FrameContentPlanner';
import type { VolumeAccumulationPlan } from '../../../../@types/rendering/VolumeAccumulationPlan';
import type { NebulaeRuntime } from '../../@types/NebulaeRuntime';
import { passDef } from '../../../../services/engine/frame/passDef';
import { deriveNebulaLiveness } from '../present/deriveNebulaLiveness';
import { drawNebula } from '../render/draw/drawNebula';

/**
 * the march into the retained half-res `nebula` row, on NEAR0. It draws the accumulation plan's
 * sample and gates on its `draw`, so at the cap it rests while the composite keeps the mean.
 */
export function nebulaPass(
  runtime: NebulaeRuntime,
  planner: FrameContentPlanner<VolumeAccumulationPlan>,
): ContentPass<'nebulae'> {
  return passDef({
    name: 'nebula',
    fade: 'nebulae',
    drawRenderers: () => ({ nebula: runtime.renderer }),
    enabled: ({ ctx, fade }) =>
      ctx.snapshot.plans.get(planner, ctx).draw &&
      deriveNebulaLiveness(runtime, ctx, fade) !== null,
    draw({ pass, view, ctx, renderers: { nebula }, fade }) {
      const live = deriveNebulaLiveness(runtime, ctx, fade);
      if (live === null) return;
      const { inputs } = ctx.snapshot.plans.get(planner, ctx);
      const { width, height } = ctx.snapshot.renderTargets.sizeOf('nebula');
      drawNebula(pass, nebula, {
        ...live,
        viewProj: view.vp,
        viewportPx: [width, height],
        // The row spans the canvas's frustum in fewer rows, so its focal term scales with height.
        pxPerRad: ctx.drawPxPerRad * (height / ctx.canvasSize.height),
        cameraPosWorld: view.camPos,
        viewSlot: ctx.viewSlot,
        steps: inputs.steps,
        jitterIndex: inputs.jitterIndex,
        weight: inputs.weight,
        fade,
      });
    },
  });
}
