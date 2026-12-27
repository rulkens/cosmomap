import { CELL_SOURCES } from '../data/cellSources.constants';
import type { CellSources } from '../@types/CellSources';
import type { OwnQuantity } from '../@types/OwnQuantity';
import type { OwnTexture } from '../@types/OwnTexture';
import type { RedrawLayer } from '../@types/RedrawLayer';

/**
 * One measured map as it would be with the edit's arms: a level, which moves smoothly with the arms
 * (`added`), times a detail, the cell's own traded for the copied places' along the seam.
 */
export function ownLayerOf(
  own: OwnTexture,
  name: OwnQuantity,
  { ask, from, weight }: CellSources,
  added: (x: number, z: number) => number,
): RedrawLayer {
  const { x, z } = own.cells[name];
  const [measured, slow, fine] = [own.measured[name], own.slow[name], own.fine[name]];
  const [least, most] = own.range[name];
  const offered = own.offered[name];
  const copied = (cell: number): number => {
    ask(cell);
    let sum = 0;
    for (let i = CELL_SOURCES * cell; i < CELL_SOURCES * (cell + 1); i++) {
      // A speck over next to no level is a huge factor, and on an arm's level a blot or a sliver.
      sum += weight[i]! * Math.min(most, Math.max(least, offered[from[i]!]!));
    }
    return sum;
  };
  const at = (cell: number, share: number): number | null => {
    const gained = added(x[cell]!, z[cell]!);
    if (share === 0 && gained === 0) return null;
    const detail = share === 0 ? fine[cell]! : fine[cell]! + share * (copied(cell) - fine[cell]!);
    if (name === 'colour') return slow[cell]! + gained + detail;
    const r = Math.sqrt(x[cell]! ** 2 + z[cell]! ** 2);
    const usual = own.between(name, r);
    // Losing an arm does not take a place below the level between arms.
    const level = Math.max(slow[cell]! + gained, Math.min(slow[cell]!, 0.6 * usual));
    if (detail < 1) return detail * level;
    const floor = 0.2 * usual + 1e-4;
    return detail * (level + floor) - floor;
  };
  return { at, differs: (cell) => Math.abs(copied(cell) - fine[cell]!) };
}
