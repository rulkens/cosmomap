import type { FlightShape } from './FlightShape';

/**
 * How the flight's cut-outs register on its stills. `target` is where the camera's target lies in
 * every still and cut-out, as shares of width and height from the top left. `scale` names the stops
 * that have a cut-out and its canvas size relative to the still: the cut-out's box is the still's
 * box scaled by it about the target.
 */
export type FlightCutouts = {
  target: Record<FlightShape, readonly [number, number]>;
  scale: Readonly<Record<string, number>>;
};
