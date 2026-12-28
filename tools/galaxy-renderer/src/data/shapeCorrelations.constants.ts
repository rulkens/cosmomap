import type { ShapeGroup } from '../../../galaxy-invent/@types/ShapeGroup';

/** Rank correlations between shape params within each group, keyed `a:b`. Written by `tools/galaxy-shapes/buildShapeDistributions.ts`; do not edit. */
export const SHAPE_CORRELATIONS: Readonly<Record<ShapeGroup, Readonly<Record<string, number>>>> = {
  E: {},
  S0: { 'radiusKpc:disc.scaleLength': 0.83, 'radiusKpc:bar.length': 0.81 },
  Sa: {
    'radiusKpc:disc.scaleLength': 0.71,
    'radiusKpc:bulge.radius': 0.63,
    'radiusKpc:bar.length': 0.72,
    'disc.youngShare:disc.gr': -0.92,
  },
  Sb: {
    'radiusKpc:disc.scaleLength': 0.69,
    'radiusKpc:bulge.radius': 0.52,
    'radiusKpc:bar.length': 0.67,
    'disc.scaleLength:disc.height': 0.73,
    'bulge.radius:arms.pitch': -0.3,
    'disc.youngShare:disc.gr': -0.92,
  },
  Sc: {
    'radiusKpc:disc.scaleLength': 0.7,
    'radiusKpc:bulge.radius': 0.08,
    'radiusKpc:bar.length': 0.45,
    'disc.scaleLength:disc.height': 0.72,
    'bulge.radius:arms.pitch': 0.08,
    'disc.youngShare:disc.gr': -0.92,
  },
  Irr: { 'radiusKpc:disc.scaleLength': 0.83, 'radiusKpc:bar.length': 0.68 },
};
