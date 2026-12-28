/** The canvas to render for one flight picture, in device pixels, and the part of it to keep. */
export type FlightShotFrame = {
  canvas: { width: number; height: number };
  /** Vertical field of view of the whole canvas. */
  fovDeg: number;
  crop: { left: number; top: number; width: number; height: number };
};
