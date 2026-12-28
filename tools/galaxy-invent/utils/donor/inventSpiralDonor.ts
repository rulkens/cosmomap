import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyDonor } from '../../@types/GalaxyDonor';
import { DONOR_GUIDE } from '../../../../src/layers/milkyWay/field/guideDonor/data/donorGuide.constants';

/** The most the seed changes the dust, as an exponent. */
const DUST = 0.25;
const TURN = 2 * Math.PI;

/**
 * `angle` in a donor turned and perhaps mirrored, by whole columns of the guide grid: the centre of
 * the column that lands closest to it.
 */
function posedAngle(angle: number, mirror: 1 | -1, rotation: number): number {
  const { az } = DONOR_GUIDE;
  const turned = Math.round((rotation / TURN) * az);
  const sought = (angle / TURN) * az;
  let best = 0;
  let miss = Infinity;
  for (let column = 0; column < az; column++) {
    const at = (((mirror * (column + 0.5 - turned)) % az) + az) % az;
    const off = Math.abs(((((at - sought) % az) + 1.5 * az) % az) - az / 2);
    if (off < miss) [miss, best] = [off, column];
  }
  return ((best + 0.5) / az) * TURN;
}

/**
 * The bulge, bar and dust amount an invented spiral is lent by one donor, the bar turned and
 * perhaps mirrored. Its arms are drawn anew (`inventArms`) and its maps painted from them.
 */
export function inventSpiralDonor(
  donors: readonly GalaxyDonor[],
  barred: boolean,
  seed: number,
): Pick<GalaxyDonor, 'id' | 'bulge' | 'bar' | 'dustAv'> & { readonly dustScale: number } {
  const random = mulberry32(seed ^ 0x494e5654); // "INVT"
  const matching = donors.filter((donor) => donor.barred === barred);
  const pool = matching.length > 0 ? matching : donors;
  // The better a donor's image covers its disc, the oftener it is drawn.
  const weights = pool.map((donor) => donor.coverage ** 2);
  let drawn = random() * weights.reduce((sum, weight) => sum + weight, 0);
  const donor = pool[weights.findIndex((weight) => (drawn -= weight) <= 0)] ?? pool[0]!;

  const mirror = random() < 0.5 ? -1 : 1;
  const rotation = TURN * random();
  const { id, bulge, bar, dustAv } = donor;
  return {
    id,
    bulge,
    bar: bar && { ...bar, angle: posedAngle(bar.angle, mirror, rotation) },
    dustAv,
    dustScale: Math.exp(DUST * (2 * random() - 1)),
  };
}
