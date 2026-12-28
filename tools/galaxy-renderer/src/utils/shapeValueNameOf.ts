import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';

const NAMES: Readonly<Record<string, ShapeValueName>> = {
  radius: 'radiusKpc',
  diskScaleLenFrac: 'disc.scaleLength',
  diskThickness: 'disc.height',
  bulgeSize: 'bulge.radius',
  barStrength: 'bar.length',
  armWinding: 'arms.pitch',
  armCount: 'arms.count',
  warpStrength: 'disc.warp.angle',
  globularCount: 'globulars.count',
};

/** The galaxy value a param sets, or null. A lenticular's bulge size sets the bulge's light. */
export function shapeValueNameOf(key: string, type: string): ShapeValueName | null {
  if (key === 'bulgeSize' && type === 'S0') return 'bulge.lightShare';
  return NAMES[key] ?? null;
}
