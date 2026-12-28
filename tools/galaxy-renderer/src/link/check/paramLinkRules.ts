import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';
import type { LinkRule } from '../../../@types/link/LinkRule';
import { PARAM_SPEC, type GalaxyParamKey } from '../../data/paramSpec';

/** The rules of one bag of an old link's knobs over `held`, the open galaxy's own. */
export function paramLinkRules(
  held: GalaxyParams['shared'] | GalaxyParams['legacy'],
  bag: 'shared' | 'legacy',
): Record<string, LinkRule> {
  const rules: Record<string, LinkRule> = {};
  for (const [name, value] of Object.entries(held ?? {})) {
    if (name === 'armAges') rules[name] = 'numbers';
    if (typeof value !== 'number') continue;
    const spec = PARAM_SPEC[name as GalaxyParamKey];
    rules[name] = spec ? [Math.min(spec.min, value), Math.max(spec.max, value)] : 'number';
  }
  return rules;
}
