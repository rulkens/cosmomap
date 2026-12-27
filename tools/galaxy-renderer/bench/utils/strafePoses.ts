import type { BenchPose } from '../../@types/bench/BenchPose';

/** Model units per parsec. */
const UNITS_PER_PC = 1 / 1666.7;
/** The workbench's right-drag: target shift per CSS px, per unit of camera distance. */
const PAN_PER_PX = 0.0016;
const AZ = 0.5;
/** Not exactly 0: the disc plane is a degenerate view axis for the dust slices. */
const EL = 0.002;

/**
 * A right-drag at `px` CSS px a frame, seen from in the disc: the eye starts `radiusKpc` out and
 * `heightPc` over the mid-plane, looks level at the centre and moves sideways.
 */
export function strafePoses(
  radiusKpc: number,
  heightPc: number,
  px: number,
  frames: number,
): BenchPose[] {
  const dist = radiusKpc * 1000 * UNITS_PER_PC;
  const y = heightPc * UNITS_PER_PC - dist * Math.sin(EL);
  return Array.from({ length: frames }, (_unused, i) => {
    const shift = i * px * dist * PAN_PER_PX;
    return {
      name: `f${String(i).padStart(3, '0')}`,
      pose: { az: AZ, el: EL, dist, target: [shift * Math.sin(AZ), y, -shift * Math.cos(AZ)] },
    };
  });
}
