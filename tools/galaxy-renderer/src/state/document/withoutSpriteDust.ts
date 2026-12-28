import type { GalaxyParams } from '../../../../../src/@types/galaxy/GalaxyParams';

/** The sprite dust pill off: a zero count at generation, the settings themselves kept. */
export function withoutSpriteDust(params: GalaxyParams): GalaxyParams {
  return { ...params, legacy: { ...params.legacy, spriteDust: 0, dustRingStrength: 0 } };
}
