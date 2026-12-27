import type { GalaxyOutline } from './GalaxyOutline';

/** An outline that may sit off the centre, as a finder proposes one. */
export type PlacedOutline = GalaxyOutline & { readonly x?: number; readonly y?: number };
