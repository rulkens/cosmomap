import type { FlightShape } from '../../../packages/website/src/@types/FlightShape';
import type { SiteShotSettings } from '../../../packages/website/src/@types/SiteShotSettings';

/** What `npm run site:flight-stills` takes; the fields are explained where they are set. */
export type FlightShotPlan = {
  simTime: string;
  width: Record<FlightShape, number>;
  aspect: Record<FlightShape, number>;
  focal: Record<FlightShape, number>;
  supersample: Record<FlightShape, number>;
  quality: number;
  cutoutQuality: number;
  edgeFade: number;
  settleMs: number;
  stops: Readonly<Record<string, FlightShotStop>>;
};

type FlightShotStop = {
  focal?: Partial<Record<FlightShape, number>>;
  supersample?: Partial<Record<FlightShape, number>>;
  settleMs?: number;
  quality?: Partial<Record<FlightShape, number>>;
  cutout?: Pick<SiteShotSettings, 'matte' | 'keepPasses'> & { density?: number; quality?: number };
};
