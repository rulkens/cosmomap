import type { Renderer } from '../../../../../@types/rendering/Renderer';
import type { OrbitTrailPickDef } from './OrbitTrailPickDef';

/** Orbit trails stamped into the r32uint pick target; draws with `drawOrbitTrailPicks`. */
export type OrbitTrailPickRenderer = Renderer<OrbitTrailPickDef>;
