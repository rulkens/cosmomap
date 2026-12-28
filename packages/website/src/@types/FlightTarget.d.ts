import type { FlightShape } from './FlightShape';

/** Where the camera's target lies in every flight still, as shares of width and height from the top left. */
export type FlightTarget = Record<FlightShape, readonly [number, number]>;
