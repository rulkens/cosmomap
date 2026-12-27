import { galaxyMapOfCodes } from '../../../../../utils/galaxy/galaxyMapOfCodes';
import type { GalaxyMapGrid } from '../../../../../@types/galaxy/GalaxyMapGrid';
import type { GeneratedMaps } from '../../../@types/galaxy/GeneratedMaps';
import type { DrawnArmsRequest } from '../../drawnArms/@types/DrawnArmsRequest';
import { knotRegions } from '../../drawnArms/utils/knotRegions';
import { lightGridOf } from '../../lightGuide/utils/lightGridOf';
import { dustPatchesKnotsOnYoung } from './dustPatchesKnotsOnYoung';

/**
 * The maps' codes as `drawnMaps.wesl` packs them (three words a cell) as a galaxy's maps, with its
 * HII knots on the brightest young cells.
 */
export function drawnMapsOf(
  words: Uint32Array,
  side: number,
  request: DrawnArmsRequest,
): GeneratedMaps {
  const cells = side * side;
  const grid: GalaxyMapGrid = { kind: 'square', size: side };
  const map = (word: number, shift: number) =>
    galaxyMapOfCodes(
      Uint8Array.from({ length: cells }, (_, i) => words[3 * i + word]! >>> shift),
      grid,
    );
  const floats = new Float32Array(words.buffer, words.byteOffset, words.length);
  const young = Float32Array.from({ length: cells }, (_, i) => floats[3 * i + 2]!);
  const centre = (index: number) => ((index + 0.5) * 2) / side - 1;
  let [sum, inside] = [0, 0];
  young.forEach((value, cell) => {
    if (Math.hypot(centre(cell % side), centre(Math.floor(cell / side))) < 1) {
      sum += value;
      inside++;
    }
  });
  const mean = sum / inside;
  const places = lightGridOf({ grid: 'square', az: side, rings: side, rMin: 0 });
  const youngAt = (x: number, z: number) => {
    const [column, row] = places
      .at(x, z)
      .map((v) => Math.min(side - 1, Math.max(0, Math.round(v))));
    return young[row! * side + column!]! / mean;
  };
  const { radiusKpc } = request;
  const knots = dustPatchesKnotsOnYoung(knotRegions(request, youngAt), young, side, radiusKpc);

  return {
    dust: map(0, 0),
    old: map(0, 8),
    young: map(0, 16),
    lineLight: map(0, 24),
    colour: map(1, 0),
    regions: knots.map(([x, z, share, radiusPc]) => ({ x, z, share, radiusPc })),
    edge: { radius: 1, beyond: 'fades' },
  };
}
