import { mat4 } from 'wgpu-matrix';
import type { CubePlacement } from '../../@types/rendering/CubePlacement';
import type { PlacedVolume } from '../../@types/rendering/PlacedVolume';
import { buildCubeModelMatrix } from './buildCubeModelMatrix';

/** The matrices a `PlacedVolume` carries, so a draw does not rebuild them every frame. */
export function cubeModelMatrices(
  placement: CubePlacement,
): Pick<PlacedVolume, 'modelMatrix' | 'invModelMatrix'> {
  const modelMatrix = buildCubeModelMatrix(placement);
  return { modelMatrix, invModelMatrix: mat4.inverse(modelMatrix) };
}
