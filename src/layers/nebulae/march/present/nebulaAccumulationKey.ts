import type { Vec3 } from '../../../../../packages/shared/src/@types/math/Vec3';
import type { Tier } from '../../../../../packages/shared/src/@types/data/Tier';
import type { NebulaLook } from '../../../../@types/data/nebula/NebulaLook';
import type { DetailRegionDraw } from '../../../../@types/rendering/DetailRegionDraw';

// About a quarter pixel of parallax on gas 0.01 pc away. The eye can be inside the nebula, and
// `stillFrames` prices its travel at 1 pc.
const EYE_STEP_MPC = 3e-12;

/**
 * Every input the nebula's running mean depends on besides `stillFrames`: a change restarts it.
 * `pipelinesReady` restarts it when the march lands, since the frames before drew nothing.
 */
export function nebulaAccumulationKey(
  tier: Tier,
  pipelinesReady: boolean,
  fade: number,
  volumeStamp: number | null,
  region: DetailRegionDraw | null,
  look: NebulaLook,
  eyeMpc: Readonly<Vec3>,
): string {
  // The fade is distance-driven and flips by an ulp at rest; 1/1024 is below sight.
  const fadeStep = Math.round(fade * 1024);
  const eyeStep = eyeMpc.map((v) => Math.round(v / EYE_STEP_MPC));
  return JSON.stringify([tier, pipelinesReady, fadeStep, volumeStamp, region, look, eyeStep]);
}
