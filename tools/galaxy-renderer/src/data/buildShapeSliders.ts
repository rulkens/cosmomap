import { classifyHubbleType } from '../../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import type { GalaxySliderSpec } from '../../@types/data/GalaxySliderSpec';

/**
 * The old generators' shape knobs that no galaxy measure covers. Irregularity and bulge knobs
 * drop out as the category loses that structure; the arm knobs need a `spiral` recipe, as arms
 * drawn from curves do not read them.
 */
export function buildShapeSliders(
  category: ReturnType<typeof classifyHubbleType>,
  spiral: boolean,
): GalaxySliderSpec[] {
  const specs: GalaxySliderSpec[] = [];
  if (category !== 'irregular') specs.push({ key: 'bulgeFalloff', label: 'Bulge falloff' });
  if (spiral && (category === 'spiral' || category === 'barred')) {
    specs.push({
      key: 'armStart',
      label: 'Arm start',
      format: (v) => v.toFixed(2),
      info: 'Multiplier on the derived arm start radius (bar/bulge-relative); below 1 pulls the arms inward toward the bulge.',
    });
    specs.push({ key: 'armCount', label: 'Spiral arms', format: (v) => String(v) });
    specs.push({ key: 'armWinding', label: 'Arm pitch' });
    specs.push({
      key: 'armFalloff',
      label: 'Outer cut-off',
      info: 'How far arms and light reach: 0 is 1.7× the disc radius, 1 is 0.65×.',
    });
    specs.push({ key: 'armEdgeVar', label: 'Arm length variation', seedKey: 'asymSeed' });
    specs.push({ key: 'armClump', label: 'Arm clumpiness', seedKey: 'clumpSeed' });
    specs.push({ key: 'armWave', label: 'Arm waviness', seedKey: 'waveSeed' });
  }
  specs.push({
    key: 'irregularity',
    label: 'Randomness / asymmetry',
    seedKey: spiral ? 'asymSeed' : undefined,
  });
  return specs;
}
