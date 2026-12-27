import type { MapLight } from '../../@types/MapLight';
import type { MapLightInputs } from '../../@types/MapLightInputs';
import { LINE_SHARE } from '../../../lightGuide/data/lineLight.constants';
import { OLD_GR, YOUNG_GR } from '../../../lightGuide/data/unmeasuredColour.constants';
import { buildLightMapMips } from '../../../lightGuide/utils/buildLightMapMips';
import { lightGridOf } from '../../../lightGuide/utils/lightGridOf';
import { oldColourOf } from '../../../lightGuide/utils/oldColourOf';
import { starColourOf } from '../../../lightGuide/utils/starColourOf';
import { decodeGalaxyMap } from '../../../../../../utils/galaxy/decodeGalaxyMap';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { MILKY_WAY_LUMINOSITY } from '../../data/milkyWayLuminosity.constants';
import { mapKnotsOf } from './mapKnotsOf';
import { unitTintOf } from './unitTintOf';

/**
 * A disc's light from its maps: the starlight of both populations as two maps, holding all of
 * `light`, and its HII regions as knots.
 */
export function mapLightOf(inputs: MapLightInputs, size?: number): MapLight {
  const { light, youngShare, gr, radiusKpc } = inputs;
  const shape = inputs.old.grid;
  const grid = lightGridOf(
    shape.kind === 'square'
      ? { grid: 'square', az: shape.size, rings: shape.size, rMin: 0 }
      : { az: shape.columns, rings: shape.rings, rMin: shape.rMin },
  );
  const { columns, rows } = grid;
  // The disc's area in outer radii, the middle no cell covers included: what a map's mean is over.
  let area = grid.coreArea;
  for (let row = 0; row < rows; row++) area += grid.cellArea(row) * columns;

  const read = (share: number, cells: Float32Array) =>
    cells.map((value) => (light * share * value) / area);
  const old = read(1 - youngShare, decodeGalaxyMap(inputs.old, 'light'));
  const young = read(youngShare, decodeGalaxyMap(inputs.young, 'light'));
  const colour = decodeGalaxyMap(inputs.colour, 'colour');
  const knots = mapKnotsOf(inputs);

  // `lineLight` is the line light outside the regions, over the cells alone.
  const lines = decodeGalaxyMap(inputs.lineLight, 'light');
  let lineTotal = 0;
  lines.forEach((value, cell) => {
    lineTotal += value * grid.cellArea(Math.floor(cell / columns));
  });
  const rest = 1 - inputs.regions.reduce((sum, region) => sum + region.share, 0);
  // Stored at a fixed share of the starlight, which the shader's `lineStrength` scales to the
  // galaxy's: the two channels of a texel share an exponent, so their sizes must stay close.
  const perLine = lineTotal > 0 ? (light * LINE_SHARE * rest) / lineTotal : 0;

  const outerRadius = unitsOfKpc(radiusKpc);
  const surface = MILKY_WAY_LUMINOSITY / outerRadius ** 2;
  const old3 = new Float32Array(old.length * 3);
  const young3 = new Float32Array(old.length * 3);
  for (let cell = 0; cell < old.length; cell++) {
    // The old part takes the colour that makes the cell's g-r with its young light.
    const lit = old[cell]! + young[cell]!;
    const oldGr = lit <= 0 ? OLD_GR : oldColourOf(gr + colour[cell]!, young[cell]! / lit, YOUNG_GR);
    const oldTint = unitTintOf(starColourOf(oldGr));
    for (let c = 0; c < 3; c++) old3[cell * 3 + c] = surface * old[cell]! * oldTint[c]!;
    // Two amounts, not a colour: the shader tints them, so the line dial needs no rebake.
    young3[cell * 3] = surface * young[cell]!;
    young3[cell * 3 + 1] = surface * perLine * lines[cell]!;
  }
  const measuredTo = inputs.edge.beyond === 'fades' ? inputs.edge.radius : undefined;
  return { mips: buildLightMapMips([old3, young3], grid, measuredTo, size), knots };
}
