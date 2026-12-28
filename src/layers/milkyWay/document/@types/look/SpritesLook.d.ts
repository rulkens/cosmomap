import type { GalaxyLegacyParams } from '../../../../../@types/galaxy/GalaxyLegacyParams';
import type { SpriteCloudLook } from './SpriteCloudLook';

export type SpritesLook = {
  readonly legacy: Required<GalaxyLegacyParams>;
  readonly cloud: SpriteCloudLook;
  readonly dustEnabled: boolean;
};
