/** `dustMapLayer/io.wesl`'s `DustLayer` struct. */
export type DustLayerUniformValues = {
  readonly rMax: number;
  readonly meanColumnTau: number;
  readonly height: number;
  readonly warpStrength: number;
  readonly warpTwist: number;
  readonly warpStartRadius: number;
  readonly windowRadius: number;
  readonly windowCell: number;
  readonly windowLevelStep: number;
};
