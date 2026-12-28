import type { Ready } from '../../../../../@types/rendering/Ready';
import type { Vec3 } from '../../../../../../packages/shared/src/@types/math/Vec3';
import type { DustWindowState } from '../@types/DustWindowState';
import type { Resourced } from '../../../../../@types/rendering/Resourced';
import type { DustColumnDef } from '../../ismMap/@types/DustColumnDef';
import type { IsmMapDef } from '../../ismMap/@types/IsmMapDef';
import { dispatchDustWindowBake } from '../../ismMap/render/dustColumn/dispatchDustWindowBake';
import type { FieldDustLayer } from '../../render/@types/FieldDustLayer';
import { planDustWindow } from './planDustWindow';

/** This view's slice of the camera window, and the layer with the radius it may now show. */
export function encodeDustWindow(
  encoder: GPUCommandEncoder,
  baker: Ready<DustColumnDef>,
  ism: Resourced<IsmMapDef>,
  state: DustWindowState,
  layer: FieldDustLayer,
  eye: Vec3,
  source: unknown,
): FieldDustLayer {
  const { rMax, height, windowCell, windowLevelStep } = layer.values;
  const tiles = planDustWindow(state, eye, windowCell, layer.window.width, source);
  if (tiles.length > 0) {
    dispatchDustWindowBake(encoder, baker, ism, tiles, {
      rMax,
      height,
      cell: windowCell,
      pcPerUnit: layer.pcPerUnit,
      levelStep: windowLevelStep,
    });
  }
  return { ...layer, values: { ...layer.values, windowRadius: state.radius } };
}
