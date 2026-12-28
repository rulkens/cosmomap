/** The workbench's picture settings; the app keeps its own. */
export type GalaxyDocumentView = {
  /** The picture's tone exposure, absolute; absent = `DEFAULT_EXPOSURE`. */
  readonly exposure?: number;
  readonly colourStrength?: number;
  /** The workbench's final picture; absent = its default. */
  readonly whiteBalanceK?: number;
  readonly tint?: number;
  readonly saturation?: number;
  readonly contrast?: number;
  readonly vignette?: number;
};
