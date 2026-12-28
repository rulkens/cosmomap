import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import type { GalaxyLightGuide } from '../../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';

/**
 * An irregular nobody measured: one measured irregular's starlight whole, turned and perhaps
 * mirrored about the centre. Guides are square grids.
 */
export function inventIrregularLight(
  irregulars: readonly GalaxyLightGuide[],
  seed: number,
): GalaxyLightGuide {
  const random = mulberry32(seed ^ 0x49525247); // "IRRG"
  const donor = irregulars[Math.floor(random() * irregulars.length)]!;
  const angle = random() * 2 * Math.PI;
  const mirror = random() < 0.5 ? -1 : 1;
  const { az, rings } = donor;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  // Bilinear in the donor's cells; `decoded` is linear light, or a colour byte.
  const turn = (decoded: readonly number[]): number[] =>
    decoded.map((_, cell) => {
      const x = (((cell % az) + 0.5) / az) * 2 - 1;
      const z = ((Math.floor(cell / az) + 0.5) / rings) * 2 - 1;
      const column = ((mirror * (x * cos - z * sin) + 1) / 2) * az - 0.5;
      const row = ((x * sin + z * cos + 1) / 2) * rings - 0.5;
      const left = Math.floor(column);
      const top = Math.floor(row);
      let value = 0;
      for (const j of [top, top + 1]) {
        for (const i of [left, left + 1]) {
          if (i < 0 || i >= az || j < 0 || j >= rings) continue;
          value += decoded[j * az + i]! * (1 - Math.abs(column - i)) * (1 - Math.abs(row - j));
        }
      }
      return value;
    });
  // Stored bytes are square roots of light, which must not be averaged.
  const turnLight = (bytes: readonly number[]) =>
    turn(bytes.map((byte) => (byte / 255) ** 2)).map((value) => Math.round(255 * Math.sqrt(value)));

  return {
    ...donor,
    young: turnLight(donor.young),
    old: turnLight(donor.old),
    ...(donor.colour && { colour: turn(donor.colour).map(Math.round) }),
  };
}
