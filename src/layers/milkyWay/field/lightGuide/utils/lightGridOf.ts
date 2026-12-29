import type { GalaxyLightGrid } from '../@types/GalaxyLightGrid';
import type { GalaxyLightGuide } from '../@types/GalaxyLightGuide';

export function lightGridOf({
  grid,
  az,
  rings,
  rMin,
}: Pick<GalaxyLightGuide, 'grid' | 'az' | 'rings' | 'rMin'>): GalaxyLightGrid {
  if (grid === 'square') {
    const area = (2 / az) * (2 / rings);
    return {
      columns: az,
      rows: rings,
      wraps: false,
      cellArea: () => area,
      at: (x, z) => [((x + 1) / 2) * az - 0.5, ((z + 1) / 2) * rings - 0.5],
      pointIn: (cell, u, v) => [
        (((cell % az) + u) / az) * 2 - 1,
        ((Math.floor(cell / az) + v) / rings) * 2 - 1,
      ],
      coreArea: 0,
    };
  }
  const step = -Math.log(rMin) / rings;
  const radiusAt = (row: number) => rMin ** (1 - row / rings);
  return {
    columns: az,
    rows: rings,
    wraps: true,
    cellArea: (row) => radiusAt(row + 0.5) ** 2 * ((2 * Math.PI * step) / az),
    at: (x, z) => [
      (Math.atan2(z, x) / (2 * Math.PI) + 1) * az - 0.5,
      Math.log(Math.max(Math.hypot(x, z), rMin) / rMin) / step - 0.5,
    ],
    pointIn: (cell, u, v) => {
      const radius = radiusAt(Math.floor(cell / az) + v);
      const angle = (((cell % az) + u) / az) * 2 * Math.PI;
      return [radius * Math.cos(angle), radius * Math.sin(angle)];
    },
    coreArea: Math.PI * rMin ** 2,
  };
}
