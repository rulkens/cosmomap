import type { ContentPass } from '../../../../@types/engine/frame/ContentPass';
import type { NebulaeRuntime } from '../../@types/NebulaeRuntime';
import { createUpsamplePass } from '../../../../services/engine/frame/passes/createUpsamplePass';
import { deriveNebulaLiveness } from '../present/deriveNebulaLiveness';

/**
 * blends the half-res `nebula` row premultiplied-over into HDR, so what lies behind the dust
 * dims. Gates on the plain liveness, never the plan's `draw`: the row holds the converged mean.
 */
export function nebulaUpsamplePass(runtime: NebulaeRuntime): ContentPass<'nebulae'> {
  return createUpsamplePass<'nebulae'>({
    name: 'nebula-upsample',
    sourceTargetId: 'nebula',
    fade: 'nebulae',
    handleOf: () => runtime.upsample,
    enabled: ({ ctx, fade }) => deriveNebulaLiveness(runtime, ctx, fade) !== null,
  });
}
