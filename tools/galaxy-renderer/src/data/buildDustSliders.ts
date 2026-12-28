import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

// Every category except elliptical; lenticular additionally
// gets the dust-ring trio (strength/radius/width, in that order).
export function buildDustSliders(
  category: ReturnType<typeof classifyHubbleType>,
): GalaxySliderSpec[] {
  if (category === 'elliptical') return [];
  const specs: GalaxySliderSpec[] = [
    { key: 'spriteDust', label: 'Dust density' },
    { key: 'dustNoise', label: 'Dust patchiness' },
    { key: 'dustNoiseScale', label: 'Dust noise scale' },
  ];
  if (category === 'lenticular') {
    specs.push({ key: 'dustRingStrength', label: 'Dust ring strength' });
    specs.push({ key: 'dustRing', label: 'Dust ring radius' });
    specs.push({ key: 'dustRingWidth', label: 'Dust ring width' });
  }
  return specs;
}
