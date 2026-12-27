/** The render knobs this builder reads — a structural subset of the tool's RenderSettings. */
export type FieldHeaderRenderLanes = {
  readonly hiiNearFadeStart: number;
  readonly hiiNearFadeEnd: number;
  readonly starGrainWarpAmp: number;
  /** 1 = the measured colour; `colourStrength.wesl` has the law. */
  readonly colourStrength: number;
};
