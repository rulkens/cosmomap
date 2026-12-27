import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';

/**
 * Where no transmission was measured: the light before dust is (1 + this x mean A_V) times what is
 * seen. Fit to the renderer on m51, NGC 1300, 3351, 4321 and 4535, within 0.1 mag.
 */
const DIMMING_PER_AV = 1.3;

/**
 * The four parts' light scaled together, keeping their ratios, so that what is left after the
 * dust is `luminosity` (Milky Way = 1). `dimming` is the light before dust over that.
 */
export function lightAtLuminosity<
  T extends Pick<Galaxy, 'disc' | 'bulge' | 'bar' | 'halo' | 'dust'>,
>(galaxy: T, luminosity: number, dimming?: number): T {
  const { disc, bulge, bar, halo, dust } = galaxy;
  const total = disc.light + bulge.light + bar.light + halo.light;
  const by = (luminosity * (dimming ?? 1 + DIMMING_PER_AV * dust.meanAv)) / total;
  return {
    ...galaxy,
    disc: { ...disc, light: disc.light * by },
    bulge: { ...bulge, light: bulge.light * by },
    bar: { ...bar, light: bar.light * by },
    halo: { ...halo, light: halo.light * by },
  };
}
