import type { GalaxyMapGrid } from '../../../src/@types/galaxy/GalaxyMapGrid';

/** Half-angle of the two sectors about the major axis (angle 0 of a polar map). */
const SECTOR = (30 * Math.PI) / 180;

/** A polar map by radius alone: each ring's median over its cells near the major axis. */
export function majorAxisProfile(
  values: Float32Array,
  grid: Extract<GalaxyMapGrid, { kind: 'polar' }>,
): Float32Array {
  const { columns, rings } = grid;
  const near = Array.from({ length: columns }, (_, column) => column).filter(
    (column) => Math.abs(Math.cos(((column + 0.5) * 2 * Math.PI) / columns)) >= Math.cos(SECTOR),
  );
  return Float32Array.from({ length: rings }, (_, ring) => {
    const cells = near.map((column) => values[ring * columns + column]!).sort((a, b) => a - b);
    return cells[cells.length >> 1]!;
  });
}
