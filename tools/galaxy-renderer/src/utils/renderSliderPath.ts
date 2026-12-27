import type { RenderSliderSpec } from '../../@types/data/RenderSliderSpec';

const BAG_PATHS = {
  mapQuality: 'document.look.map.quality',
  fieldQuality: 'document.look.field.quality',
  spriteCloud: 'document.look.sprites.cloud',
  debug: 'debug',
} as const;

/** The store path of a table-driven slider. */
export function renderSliderPath({ bag, key }: RenderSliderSpec): string {
  return `${BAG_PATHS[bag]}.${key}`;
}
