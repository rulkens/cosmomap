import type { ShapeValueName } from '../../../../src/layers/milkyWay/document/@types/ShapeValueName';

/** A real value as a person reads it: kpc, pc, degrees or percent. */
export function shapeRealText(name: ShapeValueName, real: number): string {
  if (name === 'disc.height') return `${Math.round(real * 100) * 10} pc`;
  if (name === 'bulge.lightShare') return `${Math.round(real * 100)}%`;
  if (name === 'arms.pitch') return `${Math.round(real)}°`;
  if (name === 'disc.warp.angle') return `${real.toFixed(1)}°`;
  if (name === 'disc.warp.twist') return `${Math.round(real)}°`;
  if (name === 'disc.youngShare') return `${Math.round(real)}%`;
  if (name === 'disc.gr' || name === 'dust.meanAv') return `${real.toFixed(2)} mag`;
  if (name === 'arms.count' || name === 'globulars.count') return `${Math.round(real)}`;
  return `${real < 10 ? real.toFixed(1) : Math.round(real)} kpc`;
}
