import type { OrbitTrail } from './OrbitTrail';

/** A trail a view shows, with the packed pick id of the body it belongs to. */
export type VisibleOrbitTrail = OrbitTrail & { readonly pickId: number };
