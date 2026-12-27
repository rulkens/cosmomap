import type { GalaxyCurve } from '../../../../src/@types/galaxy/GalaxyCurve';

const NODE_LANES = ['angle', 'radius', 'width', 'contrast'] as const;

/** The curves of an image tracer's `trace.json`, or null when the text is not one. */
export function parseGalaxyTrace(json: string): readonly GalaxyCurve[] | null {
  let curves: unknown;
  try {
    curves = (JSON.parse(json) as { curves?: unknown } | null)?.curves;
  } catch {
    return null;
  }
  if (!Array.isArray(curves)) return null;
  const drawable = (curve: Partial<GalaxyCurve> | null): boolean =>
    Array.isArray(curve?.nodes) &&
    curve.nodes.every((node) => NODE_LANES.every((lane) => Number.isFinite(node?.[lane])));
  return curves.every(drawable) ? (curves as GalaxyCurve[]) : null;
}
