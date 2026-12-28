import type { GalaxyMapGrid } from '../../../../../@types/galaxy/GalaxyMapGrid';
import { checkValue } from './checkValue';
import { oneOf } from './oneOf';

export function checkMapGrid(grid: unknown, path: string): void {
  checkValue(grid, { kind: oneOf('polar', 'square') }, path);
  const square = (grid as GalaxyMapGrid).kind === 'square';
  checkValue(grid, square ? { size: 0 } : { columns: 0, rings: 0, rMin: 0 }, path);
}
