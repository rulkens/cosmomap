import type { MapModel } from './MapModel';
import type { MapModelInput } from './MapModelInput';

/** `FieldModelAsset`, for Map: the committed model with what it was built from. */
export type MapModelAsset = {
  readonly input: MapModelInput;
  readonly model: MapModel;
  readonly seq: number;
};
