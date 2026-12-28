import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

// The legacy-only trio: `armWidth`/`armStrength`/`subArms` drive ONLY the
// sprite generator, so this group — unlike the shared arm fields in
// `buildShapeSliders`'s `ARM_KEYS` above — stays under LEGACY MODEL.
export function buildArmSliders(
  category: ReturnType<typeof classifyHubbleType>,
): GalaxySliderSpec[] {
  if (category !== 'spiral' && category !== 'barred') return [];
  return [
    { key: 'armWidth', label: 'Arm width' },
    { key: 'armStrength', label: 'Arm definition' },
    { key: 'subArms', label: 'Sub-arms / spurs' },
  ];
}
