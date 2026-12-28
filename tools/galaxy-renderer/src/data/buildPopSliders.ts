import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

// hii/youngStars/metallicity for star-forming categories. PARAM_SPEC has one
// `hii` entry, so every category shows [0, 2], though `randomGalaxyParams`
// caps irregular's *sampled* hii at 0.5.
export function buildPopSliders(
  category: ReturnType<typeof classifyHubbleType>,
): GalaxySliderSpec[] {
  if (category !== 'spiral' && category !== 'barred' && category !== 'irregular') return [];
  const specs: GalaxySliderSpec[] = [
    {
      key: 'hii',
      label: category === 'irregular' ? 'Star-forming regions' : 'HII / star-forming',
    },
    { key: 'youngStars', label: 'Young blue stars' },
    { key: 'metallicity', label: 'HII colour · metallicity' },
  ];
  return specs;
}
