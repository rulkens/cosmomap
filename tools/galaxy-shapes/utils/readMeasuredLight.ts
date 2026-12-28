import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { ShapeGroup } from '../../../src/layers/milkyWay/document/@types/ShapeGroup';
import { shapeGroupOf } from '../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import { GENERATED_DUST_AV } from '../../../src/layers/milkyWay/field/dust/data/generatedDustAv.constants';
import {
  OLD_GR,
  YOUNG_GR,
} from '../../../src/layers/milkyWay/field/lightGuide/data/unmeasuredColour.constants';
import type { GalaxyDustSeedEntry } from '../../galaxy-dust/@types/GalaxyDustSeedEntry';
import { rawDataPath } from '../../utils/io/rawDataRegistry';
import type { MeasuredLight } from '../@types/MeasuredLight';
import { readJson } from './readJson';

/** A colour this close to the one `discValuesOfGuide` makes up from the young share is that one. */
const MADE_UP_GR = 0.002;

/**
 * The disc light of every measured spiral's document. The held-out galaxies stay unread, and so does
 * the Milky Way, whose young share is defined otherwise (not the blue excess). A value that is the
 * stand-in for an unmeasured one is left out.
 */
export function readMeasuredLight(root: string): readonly MeasuredLight[] {
  const seeds = readJson(rawDataPath('galaxy-dust.seed')) as GalaxyDustSeedEntry[];
  const held = new Set(seeds.filter((entry) => entry.heldOut).map((entry) => entry.id));
  return readdirSync(join(root, 'documents')).flatMap((file) => {
    if (!file.endsWith('.json')) return [];
    const id = file.replace(/\.json$/, '');
    if (id === 'milky-way' || held.has(id)) return [];
    const { galaxy } = readJson(join(root, 'documents', file)) as {
      galaxy: {
        hubbleType: string;
        disc: { youngShare: number; gr: number };
        dust: { meanAv: number };
      };
    };
    const group: ShapeGroup = shapeGroupOf(galaxy.hubbleType);
    if (group !== 'Sa' && group !== 'Sb' && group !== 'Sc') return [];
    const { youngShare, gr } = galaxy.disc;
    const { meanAv } = galaxy.dust;
    const madeUp = OLD_GR + youngShare * (YOUNG_GR - OLD_GR);
    return [
      {
        group,
        youngShare,
        gr: Math.abs(gr - madeUp) > MADE_UP_GR ? gr : null,
        meanAv: Math.abs(meanAv - GENERATED_DUST_AV.spiral) > 1e-6 ? meanAv : null,
      },
    ];
  });
}
