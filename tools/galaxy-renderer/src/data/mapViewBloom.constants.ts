/**
 * The bloom a Map galaxy opens with, in the workbench and the bench. The threshold is over a
 * nucleus's light, which would wash out the lanes across it (M104's, NGC 1365's), and under the
 * peaks of the bright stars, which the points' glow pass tests against it. At the app's 0.8 the
 * glows read as balls.
 */
export const MAP_VIEW_BLOOM = { bloom: 0.4, bloomThreshold: 6 } as const;
