import { DEFAULT_ARM_WIDTH_SCALE } from '../data/defaultArmWidthScale.constants';
import { DEFAULT_ARM_CONTRAST } from '../data/defaultArmContrast.constants';
import { smoothstep } from '../../../src/utils/math/smoothstep';
import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { GalaxyFieldTuning } from '../../../src/layers/milkyWay/field/mixture/@types/GalaxyFieldTuning';
import type { GalaxyStructure } from '../@types/GalaxyStructure';
import type { GalaxyStructureCurve } from '../@types/GalaxyStructureCurve';

/** Share of a curve's arc length over which `gas` ramps from 0 at a loose end. */
const END_TAPER_FRAC = 0.15;

/** Cumulative disc-plane arc length at each node of a traced curve. */
function arcLengths({ nodes }: GalaxyCurve): readonly number[] {
  let total = 0;
  return nodes.map((node, k) => {
    const prev = nodes[k - 1] ?? node;
    total += Math.hypot(
      node.radius * Math.cos(node.angle) - prev.radius * Math.cos(prev.angle),
      node.radius * Math.sin(node.angle) - prev.radius * Math.sin(prev.angle),
    );
    return total;
  });
}

const lengthOf = ({ arcs }: { readonly arcs: readonly number[] }): number => arcs[arcs.length - 1]!;

/**
 * The traced producer: fills the lanes the tracer does not measure. Lengths
 * are already disc units. `width` (as traced) and `contrast` (measured on
 * dust) are scaled by their arm knobs relative to those knobs' defaults.
 */
export function structureFromTrace(
  traced: readonly GalaxyCurve[],
  tuning: GalaxyFieldTuning,
): GalaxyStructure {
  const contrastGain = (tuning.arms.contrast - 1) / (DEFAULT_ARM_CONTRAST - 1);
  const widthGain = tuning.arms.widthScale / DEFAULT_ARM_WIDTH_SCALE;
  // A curve with no length has nothing to draw; parents are re-indexed around the gaps.
  const measured = traced.map((curve) => ({ curve, arcs: arcLengths(curve) }));
  const kept = measured.filter(({ arcs }) => arcs[arcs.length - 1]! > 0);
  const armLengths = kept.filter(({ curve }) => curve.kind === 'arm').map(lengthOf);
  const meanArmLength = armLengths.reduce((a, b) => a + b, 0) / Math.max(1, armLengths.length);
  const newIndex = new Map(kept.map(({ curve }, i) => [curve, i]));

  const curves = kept.map(({ curve, arcs }): GalaxyStructureCurve => {
    const length = arcs[arcs.length - 1]!;
    // A score of 0 would lose the envelope stars read as `gas / significance`.
    const significance = Math.max(curve.significance, 1e-6);
    const taper = END_TAPER_FRAC * length;
    const parent = curve.parent === null ? null : (newIndex.get(traced[curve.parent]!) ?? null);
    return {
      kind: curve.kind,
      parent,
      significance,
      share: length / (meanArmLength || length),
      age: 0,
      nodes: curve.nodes.map((node, k) => ({
        angle: node.angle,
        radius: node.radius,
        width: node.width * widthGain,
        contrast: node.contrast * contrastGain,
        // The inner end of a branch sits on its parent, so it is not loose.
        gas:
          significance *
          (parent === null ? smoothstep(0, taper, arcs[k]!) : 1) *
          smoothstep(0, taper, length - arcs[k]!),
        clump: 1,
        starOffset: 0,
        measure: arcs[k]! / length,
      })),
    };
  });

  const radii = curves.flatMap((curve) => curve.nodes.map((node) => node.radius));
  return {
    curves,
    laneSlope: 0,
    rMin: radii.length > 0 ? Math.min(...radii) : 0,
    rMax: radii.length > 0 ? Math.max(...radii) : 1,
  };
}
