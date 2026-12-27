import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { LinkRule } from '../../../@types/link/LinkRule';
import { MEASURE_ROWS } from '../../data/measureRows';
import { checkedLinkValues } from './checkedLinkValues';

const ROWS = Object.values(MEASURE_ROWS).flat();
const RADIUS = ROWS.find((row) => row.name === 'radiusKpc')!;

/**
 * The rules of a link's `g` over `galaxy`: each slider's range, which holds the loaded value. A length is a share of the radius, so it also reaches as far as a
 * change of radius, or a dragged outline (one radius), can carry it.
 */
export function galaxyLinkRules(galaxy: Galaxy, sentRadius: unknown): Record<string, LinkRule> {
  // Every length is reckoned at the radius the link gives the galaxy, held as its slider holds it.
  const own = galaxy.radiusKpc;
  const slider: LinkRule = [Math.min(RADIUS.min, own), Math.max(RADIUS.max, own)];
  const { values } = checkedLinkValues({ radiusKpc: sentRadius }, { radiusKpc: slider }, 'g');
  const radiusKpc = (values.radiusKpc as number | undefined) ?? own;
  const rules: Record<string, LinkRule> = { seed: 'number' };
  const light = galaxy.disc.light + galaxy.bulge.light + galaxy.bar.light + galaxy.halo.light;
  for (const { name, min, max } of ROWS) {
    const { read, write, unit } = GALAXY_MEASURES[name];
    if (!write) continue;
    const held = read(galaxy);
    let range: [number, number] = [Math.min(min, held ?? min), Math.max(max, held ?? max)];
    if (unit === 'kpc' && name !== 'radiusKpc') {
      const grown = radiusKpc / galaxy.radiusKpc;
      range = [
        Math.min(
          range[0],
          (held ?? min) * grown,
          (min * radiusKpc) / Math.max(RADIUS.max, galaxy.radiusKpc),
          0.01 * radiusKpc,
        ),
        Math.max(
          range[1],
          (held ?? max) * grown,
          (max * radiusKpc) / Math.min(RADIUS.min, galaxy.radiusKpc),
          radiusKpc,
        ),
      ];
    }
    // An outline dragged from a bulge to a bar takes the light with it.
    if (name === 'bulge.light' || name === 'bar.light') range[1] = Math.max(range[1], light);
    // An angle comes round: any is one the slider has.
    rules[name] = name === 'bar.angle' ? 'number' : range;
  }
  return rules;
}
