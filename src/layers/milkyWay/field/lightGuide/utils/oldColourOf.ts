import { greenShareOf } from '../../../../../utils/galaxy/greenShareOf';

/**
 * The g-r of what is left of light of colour `total` once a `share` of colour `young` is taken
 * out, shares and colours being of the g, r mean flux. Held to -0.2..1.05 mag, the floor for a
 * document assembled before its young light was split off by colour (`youngByColour`).
 */
export function oldColourOf(total: number, share: number, young: number): number {
  const green = greenShareOf(total) - share * greenShareOf(young);
  const red = 2 - greenShareOf(total) - share * (2 - greenShareOf(young));
  if (green <= 0 || red <= 0) return 1.05;
  return Math.min(1.05, Math.max(-0.2, -2.5 * Math.log10(green / red)));
}
