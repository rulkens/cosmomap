/** Field's render knobs, named as the workbench's `RenderSettings` names them. */
export type FieldQuality = {
  readonly fieldDivisor: number;
  readonly dustDivisor: number;
  readonly extrasDivisor: number;
  readonly shellsDivisor: number;
  readonly youngDivisor: number;
  readonly digDivisor: number;
  readonly hiiNearFadeStart: number;
  readonly hiiNearFadeEnd: number;
  readonly starGrainFeatureScaleNear: number;
  readonly starGrainFeatureScaleFar: number;
  readonly starGrainWarpAmp: number;
  readonly cutFloor: number;
  readonly youngDiscFadeGone: number;
  readonly youngDiscFadeFull: number;
};
