import type { GalaxyMapGrid } from '../../../../../../@types/galaxy/GalaxyMapGrid';
import { lightGridOf } from '../../../lightGuide/utils/lightGridOf';
import type { RedrawCells } from '../@types/RedrawCells';
import { polarBlur } from './polarBlur';
import { squareBlur } from './squareBlur';

const TURN = 2 * Math.PI;

/** The cells of a map's grid: a measured map's is polar, a generated one's square. */
export function redrawCellsOf(grid: GalaxyMapGrid): RedrawCells {
  const [columns, rows] =
    grid.kind === 'square' ? [grid.size, grid.size] : [grid.columns, grid.rings];
  const cells = lightGridOf(
    grid.kind === 'square'
      ? { grid: 'square', az: columns, rings: rows, rMin: 0 }
      : { az: columns, rings: rows, rMin: grid.rMin },
  );
  const x = new Float32Array(columns * rows);
  const z = new Float32Array(x.length);
  const radius = new Float32Array(x.length);
  const areas = Float64Array.from({ length: rows }, (_, row) => cells.cellArea(row));
  const nearest = (px: number, pz: number): number => {
    const [column, row] = cells.at(px, pz);
    const down = Math.min(rows - 1, Math.max(0, Math.round(row!)));
    const along = Math.round(column!);
    return (
      down * columns +
      (cells.wraps ? (along + columns) % columns : Math.min(columns - 1, Math.max(0, along)))
    );
  };
  const place = (cell: number, px: number, pz: number, r: number) => {
    [x[cell], z[cell], radius[cell]] = [px, pz, r];
  };

  if (grid.kind === 'square') {
    for (let cell = 0; cell < x.length; cell++) {
      const [px, pz] = cells.pointIn(cell, 0.5, 0.5);
      place(cell, px, pz, Math.hypot(px, pz));
    }
    const turned = (cell: number, by: number) => {
      const [cos, sin] = [Math.cos(by), Math.sin(by)];
      return nearest(x[cell]! * cos - z[cell]! * sin, x[cell]! * sin + z[cell]! * cos);
    };
    const blur = (values: Float32Array, sigma: number) => squareBlur(values, columns, sigma);
    return { columns, x, z, radius, areas, nearest, turned, blur };
  }

  // By tables: `pointIn` a cell costs a power and two trigonometries, over most of a million.
  const turn = Array.from({ length: columns }, (_, c) => {
    const [px, pz] = cells.pointIn(c, 0.5, 0.5);
    return [px / Math.hypot(px, pz), pz / Math.hypot(px, pz)] as const;
  });
  const radii = Float64Array.from({ length: rows }, (_, row) =>
    Math.hypot(...cells.pointIn(row * columns, 0.5, 0.5)),
  );
  for (let cell = 0; cell < x.length; cell++) {
    const r = radii[Math.floor(cell / columns)]!;
    const [cos, sin] = turn[cell % columns]!;
    place(cell, r * cos, r * sin, r);
  }
  // Along its ring a turn is a whole number of cells: the bytes are copied, not resampled.
  const turned = (cell: number, by: number) => {
    const column = cell % columns;
    return cell - column + ((column + Math.round((by / TURN) * columns) + columns) % columns);
  };
  const blur = (values: Float32Array, sigma: number) => polarBlur(values, radii, sigma);
  return { columns, x, z, radius, areas, nearest, turned, blur };
}
