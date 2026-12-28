/**
 * How one stop's picture is drawn at a pose. `scale`, about the camera's target, and `feather` (how
 * far the soft rim has come in from outside the stage, 0 to 1) place the still; `scale` also places
 * the cut-out under it, so the two stay registered. `opacity` is the still's, `cutout` the cut-out's.
 */
export type FlightStillFrame = {
  opacity: number;
  scale: number;
  feather: number;
  cutout: number;
};
