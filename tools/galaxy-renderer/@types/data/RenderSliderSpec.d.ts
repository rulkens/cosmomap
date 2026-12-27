import type { SliderField } from '../../../../packages/shared/src/@types/data/SliderField';
import type { FieldQuality } from '../../../../src/layers/milkyWay/document/@types/look/FieldQuality';
import type { SpriteCloudLook } from '../../../../src/layers/milkyWay/document/@types/look/SpriteCloudLook';
import type { DebugState } from '../state/DebugState';
import type { MapQualityKey } from './MapQualityKey';

/**
 * One slider row of a render-settings section. `bag` names where the knob lives: the open look's
 * `map.quality`, `field.quality` or `sprites.cloud`, or the `debug` slice.
 */
export type RenderSliderSpec = (
  | (SliderField<MapQualityKey> & { readonly bag: 'mapQuality' })
  | (SliderField<keyof FieldQuality> & { readonly bag: 'fieldQuality' })
  | (SliderField<keyof SpriteCloudLook> & { readonly bag: 'spriteCloud' })
  | (SliderField<
      {
        [K in keyof DebugState]: DebugState[K] extends number ? K : never;
      }[keyof DebugState]
    > & { readonly bag: 'debug' })
) & {
  readonly info: string;
  /** The knob holds a power of two: `min`, `max` and `step` count its exponent, `format` the value. */
  readonly log2?: true;
};
