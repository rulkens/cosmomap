/**
 * One arm of a logarithmic spiral about (12, 12) in an icon's 24-unit box, from radius `from`
 * at angle 0 (+x) to radius `to` after `turns`, clockwise on screen.
 */
export function spiralArmPath(from: number, to: number, turns: number): string {
  const sweep = turns * 2 * Math.PI;
  const growth = Math.log(to / from) / sweep;
  const steps = Math.ceil(turns * 32);
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const theta = (sweep * i) / steps;
    const r = from * Math.exp(growth * theta);
    return `${(12 + r * Math.cos(theta)).toFixed(2)} ${(12 + r * Math.sin(theta)).toFixed(2)}`;
  });
  return `M${points.join('L')}`;
}
