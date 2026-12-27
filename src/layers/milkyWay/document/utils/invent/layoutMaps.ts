import { encodeGalaxyMap } from '../../../../../utils/galaxy/encodeGalaxyMap';
import type { GalaxyMapGrid } from '../../../../../@types/galaxy/GalaxyMapGrid';
import type { GalaxyMaps } from '../../../@types/galaxy/GalaxyMaps';
import { DONOR_GUIDE } from '../../../field/guideDonor/data/donorGuide.constants';
import type { GalaxyDiscLayout } from '../../../field/structure/@types/GalaxyDiscLayout';
import type { GalaxyLayoutBlob } from '../../../field/structure/@types/GalaxyLayoutBlob';
import { layoutDustGuide } from '../../../field/structure/utils/layoutDustGuide';

/** Each cell's centre on the disc plane, and its area (arbitrary unit). */
function cellsOf(grid: GalaxyMapGrid): readonly (readonly [x: number, z: number, area: number])[] {
  if (grid.kind === 'square') {
    const at = (i: number) => ((i + 0.5) / grid.size) * 2 - 1;
    return Array.from(
      { length: grid.size ** 2 },
      (_, cell) => [at(cell % grid.size), at(Math.floor(cell / grid.size)), 1] as const,
    );
  }
  const { columns, rings, rMin } = grid;
  return Array.from({ length: columns * rings }, (_, cell) => {
    const radius = rMin ** (1 - (Math.floor(cell / columns) + 0.5) / rings);
    const angle = (((cell % columns) + 0.5) / columns) * 2 * Math.PI;
    return [radius * Math.cos(angle), radius * Math.sin(angle), radius ** 2] as const;
  });
}

/** The blobs as surface light, each keeping its whole share, also what falls off the grid. */
function blobCells(blobs: readonly GalaxyLayoutBlob[], grid: GalaxyMapGrid): Float32Array {
  const cells = cellsOf(grid);
  const out = new Float32Array(cells.length);
  const one = new Float64Array(cells.length);
  for (const blob of blobs) {
    const cos = Math.cos(blob.angle);
    const sin = Math.sin(blob.angle);
    let held = 0;
    cells.forEach(([x, z, area], cell) => {
      const along = ((x - blob.x) * cos + (z - blob.z) * sin) / blob.major;
      const across = ((z - blob.z) * cos - (x - blob.x) * sin) / blob.minor;
      one[cell] = Math.exp(-0.5 * (along * along + across * across));
      held += one[cell]! * area;
    });
    if (held > 0) one.forEach((value, cell) => (out[cell]! += (blob.share * value) / held));
  }
  return out;
}

/**
 * A disc layout as maps: its stars on `grid`, its dust on the layout's own rings. Colour is flat.
 * All maps are empty without a layout.
 */
export function layoutMaps(
  layout: GalaxyDiscLayout | null,
  grid: GalaxyMapGrid,
): Pick<GalaxyMaps, 'dust' | 'old' | 'young' | 'colour'> {
  const empty = new Float32Array(cellsOf(grid).length);
  let dust = encodeGalaxyMap(empty, grid, 'light');
  if (layout && layout.dust.blobs.length > 0) {
    const guide = layoutDustGuide(layout);
    const own = {
      kind: 'polar' as const,
      columns: guide.az,
      rings: guide.rings,
      rMin: DONOR_GUIDE.rMin,
    };
    dust = encodeGalaxyMap(guide.column, own, 'light');
  }
  return {
    dust,
    old: encodeGalaxyMap(blobCells(layout?.stars ?? [], grid), grid, 'light'),
    young: encodeGalaxyMap(empty, grid, 'light'),
    colour: encodeGalaxyMap(empty, grid, 'colour'),
  };
}
