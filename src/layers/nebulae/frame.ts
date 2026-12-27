import type { FrameContentPlanner } from '../../@types/engine/frame/FrameContentPlanner';
import type { VolumeAccumulationPlan } from '../../@types/rendering/VolumeAccumulationPlan';
import type { NebulaeRuntime } from './@types/NebulaeRuntime';
import { ready } from '../../services/gpu/ready';
import { planVolumeAccumulation } from '../../utils/volume/planVolumeAccumulation';
import { deriveNebulaLiveness } from './march/present/deriveNebulaLiveness';
import { nebulaAccumulationKey } from './march/present/nebulaAccumulationKey';
import { NEBULA_MARCH_STEPS_BY_TIER } from './march/data/nebulaMarchStepsByTier.constants';
import { NEBULA_SAMPLE_CAP_BY_TIER } from './march/data/nebulaSampleCapByTier.constants';

/**
 * per view, this frame's step of the nebula's running mean. It reads the liveness both passes
 * read; its `restart` clears the retained `nebula` target through the render line's
 * `restartPlanner`.
 */
export function nebulaAccumulationPlanner(
  runtime: NebulaeRuntime,
): Extract<FrameContentPlanner<VolumeAccumulationPlan, 'nebulae'>, { scope: 'perView' }> {
  return {
    name: 'nebula-accumulation',
    scope: 'perView',
    fade: 'nebulae',
    plan: (view, state, prev, fade) => {
      const live = deriveNebulaLiveness(runtime, view, fade);
      const inputsKey =
        live === null
          ? null
          : nebulaAccumulationKey(
              state.tier,
              // Asking starts the compile.
              ready(runtime.renderer.device, runtime.renderer) !== null,
              fade,
              runtime.volume.committed()?.loadedAtMs ?? null,
              live.region,
              live.look,
              view.drawCamPos,
            );
      return planVolumeAccumulation(
        prev,
        view,
        state,
        inputsKey,
        NEBULA_SAMPLE_CAP_BY_TIER,
        NEBULA_MARCH_STEPS_BY_TIER,
      );
    },
  };
}
