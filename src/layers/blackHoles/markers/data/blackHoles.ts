/**
 * `BLACK_HOLES` — the scene's black holes. Sgr A* only today; a second row
 * (M87*) is data, not code. Inclination, position angle and flicker are
 * visual taste, not measurements.
 */

import type { BlackHoleRow } from '../../@types/BlackHoleRow';
import { SGR_A_STAR_MASS_SOLAR } from '../../../../data/bodies/sgrAStarMassSolar';
import { SGR_A_STAR_ENTRY } from '../../sources/sgrAStar';

export const BLACK_HOLES: readonly BlackHoleRow[] = [
  {
    id: SGR_A_STAR_ENTRY.id,
    massSolar: SGR_A_STAR_MASS_SOLAR,
    capture: 'sgrAStar',
    standoffRadii: 2.0,
    // Warm orange, tuned to read against the additive HDR field it shares with
    // the seeded-body glints.
    glintTint: [1, 0.55, 0.2],
    glintBaseIntensity: 0.8,
    wikiTitle: 'Sagittarius_A*',
    description:
      "The supermassive black hole at the centre of the Milky Way, about 26,700 light-years from the Sun, with the mass of about four million Suns inside a region smaller than Mercury's orbit. Its mass comes from tracking the S-stars in orbit around it. S2 passes within 120 AU at more than 7,000 km/s, and that work shared the 2020 Nobel Prize in Physics. The radius shown is the event horizon.",
  },
];
