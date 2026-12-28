/** The sprite cloud's render knobs, named as the workbench's `RenderSettings` and `LodSettings` name them. */
export type SpriteCloudLook = {
  readonly sizeScale: number;
  readonly starIntensity: number;
  readonly starPxMin: number;
  readonly starPxMax: number;
  readonly softness: number;
  readonly aggregateDivisor: number;
  readonly lodApparent: number;
};
