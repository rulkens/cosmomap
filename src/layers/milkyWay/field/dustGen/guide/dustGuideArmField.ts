import { smoothstep } from '../../../../../utils/math/smoothstep';
import type { GalaxyStructure } from '../../structure/@types/GalaxyStructure';

const FOUR_LN_2 = 4 * Math.LN2;
/** Widest crest FWHM, disc units: a stellar arm's width would wash the dust lane out. */
const WIDEST = 0.08;
/** Level inside a bar away from its lanes: bars are swept nearly clear. */
const BAR_HOLLOW = -0.8;

/**
 * The structure's curves rasterised on a log-polar guide grid: 1 on an arm crest, falling as a
 * Gaussian of the node's FWHM. Inside the bar lanes' radius the floor is negative.
 */
export function dustGuideArmField(
  structure: GalaxyStructure,
  az: number,
  rings: number,
  rMin: number,
): Float32Array {
  const field = new Float32Array(az * rings);
  const barRadius = Math.max(
    0,
    ...structure.curves
      .filter((curve) => curve.kind === 'barLane')
      .flatMap((curve) => curve.nodes.map((node) => node.radius)),
  );
  // Producers differ in what `gas` calls full; a typical strong arm node reads 1.
  const strengths = structure.curves
    .filter((curve) => curve.kind === 'arm')
    .flatMap((curve) => curve.nodes.map((node) => node.gas * Math.min(1.5, node.clump)))
    .sort((a, b) => a - b);
  const full = strengths[Math.floor(0.8 * (strengths.length - 1))] || 1;
  for (const curve of structure.curves) {
    const points = curve.nodes.map((node) => ({
      x: node.radius * Math.cos(node.angle),
      y: node.radius * Math.sin(node.angle),
      width: Math.min(node.width, WIDEST),
      gas: Math.min(1.3, (node.gas * Math.min(1.5, node.clump)) / full),
    }));
    for (let k = 1; k < points.length; k++) {
      const from = points[k - 1]!;
      const to = points[k]!;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const lengthSq = dx * dx + dy * dy || 1e-12;
      const width = Math.max(from.width, to.width, 1e-3);
      const reach = 1.5 * width + Math.sqrt(lengthSq);
      const centre = Math.hypot(from.x + dx / 2, from.y + dy / 2);
      const ringOf = (r: number) => (1 - Math.log(Math.max(r, rMin)) / Math.log(rMin)) * rings;
      const last = Math.min(rings - 1, Math.ceil(ringOf(centre + reach)));
      for (let ring = Math.max(0, Math.floor(ringOf(centre - reach))); ring <= last; ring++) {
        const radius = rMin ** (1 - (ring + 0.5) / rings);
        for (let i = 0; i < az; i++) {
          const angle = ((i + 0.5) / az) * 2 * Math.PI;
          const px = radius * Math.cos(angle) - from.x;
          const py = radius * Math.sin(angle) - from.y;
          const t = Math.min(1, Math.max(0, (px * dx + py * dy) / lengthSq));
          const distance = Math.hypot(px - t * dx, py - t * dy);
          const fwhm = Math.max(from.width + t * (to.width - from.width), 1e-3);
          const gas = from.gas + t * (to.gas - from.gas);
          const value = gas * Math.exp(-FOUR_LN_2 * (distance / fwhm) ** 2);
          const cell = ring * az + i;
          if (value > field[cell]!) field[cell] = value;
        }
      }
    }
  }
  for (let ring = 0; ring < rings; ring++) {
    const radius = rMin ** (1 - (ring + 0.5) / rings);
    if (barRadius > 0) {
      const share = 1 - smoothstep(0.6 * barRadius, 1.4 * barRadius, radius);
      const hollow = BAR_HOLLOW * share;
      // Arms rise out of the hollow: replacing it past a threshold would leave a hard edge.
      for (let cell = ring * az; cell < (ring + 1) * az; cell++) {
        field[cell]! += hollow * (1 - Math.min(1, field[cell]!));
      }
    }
  }
  return field;
}
