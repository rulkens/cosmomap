import type { GalaxyLook } from '../../../../../../src/layers/milkyWay/document/@types/look/GalaxyLook';
import type { RenderSliderSpec } from '../../../../@types/data/RenderSliderSpec';
import type { DebugState } from '../../../../@types/state/DebugState';

/** The number a slider row holds, from the bag it names. */
export function heldBy(spec: RenderSliderSpec, look: GalaxyLook, debug: DebugState): number {
  switch (spec.bag) {
    case 'mapQuality':
      return look.map.quality[spec.key];
    case 'fieldQuality':
      return look.field.quality[spec.key];
    case 'spriteCloud':
      return look.sprites.cloud[spec.key];
    case 'debug':
      return debug[spec.key];
  }
}
