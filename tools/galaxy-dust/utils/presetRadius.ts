/** `shared.radius` of a galaxy `kpc` across its half: 1 is 10 model units of 1666.7 pc. */
export function presetRadius(kpc: number): number {
  return kpc / 16.667;
}
