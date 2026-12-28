import type { FlightShape } from '../../../packages/website/src/@types/FlightShape';

/** What `npm run site:flight-stills` takes; the fields are explained where they are set. */
export type FlightShotPlan = {
  simTime: string;
  size: Record<FlightShape, { width: number; height: number }>;
  focal: Record<FlightShape, number>;
  supersample: Record<FlightShape, number>;
  settleMs: number;
  stops: Readonly<Record<string, FlightShotStop>>;
};

type FlightShotStop = {
  size?: Partial<Record<FlightShape, { width: number; height: number }>>;
  focal?: Partial<Record<FlightShape, number>>;
  supersample?: Partial<Record<FlightShape, number>>;
  settleMs?: number;
  quality?: Partial<Record<FlightShape, number>>;
};
