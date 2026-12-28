import type { RenderSettings } from '../../../@types/engine/RenderSettings';
import { debugGalaxyWeight } from '../frame/debugGalaxyWeight';
import { debugViewWeights } from '../frame/debugViewWeights';
import { AS_RENDERED_WHITE_K } from '../../data/asRenderedWhiteK.constants';

/**
 * False at identity, and while a debug view stands alone (no galaxy left under it): its colours
 * are data. The pre-tone pass is then skipped and the composite reads the scene. Below full
 * weight a view is a mix with the galaxy, which keeps its balance.
 */
export function linearGradeIsActive(render: RenderSettings): boolean {
  const { whiteBalanceK, tint, saturation } = render;
  if (debugGalaxyWeight(debugViewWeights(render)) === 0) return false;
  return whiteBalanceK !== AS_RENDERED_WHITE_K || tint !== 0 || saturation !== 1;
}
