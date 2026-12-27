import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';
import type { LinkRule } from '../../../@types/link/LinkRule';
import { DEFAULT_SPIRAL_RECIPE } from '../../data/defaultSpiralRecipe';
import { PARAM_SPEC, type GalaxyParamKey } from '../../data/paramSpec';

/** The rules of one bag of an old link's knobs over `held`, the open galaxy's own. */
export function paramLinkRules(
  held: GalaxyParams['shared'] | GalaxyParams['legacy'],
  bag: 'shared' | 'legacy',
): Record<string, LinkRule> {
  const known: Record<string, unknown> = {
    ...(bag === 'shared' && { ...DEFAULT_SPIRAL_RECIPE, barAngleDeg: 0 }),
    ...held,
  };
  const rules: Record<string, LinkRule> = bag === 'shared' ? { tracedCurves: 'list' } : {};
  for (const [name, value] of Object.entries(known)) {
    if (name === 'armAges') rules[name] = 'numbers';
    if (typeof value !== 'number') continue;
    const spec = PARAM_SPEC[name as GalaxyParamKey];
    rules[name] = spec ? [Math.min(spec.min, value), Math.max(spec.max, value)] : 'number';
  }
  return rules;
}
