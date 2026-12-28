import type { GalaxyArmCurve } from '../../../../../../@types/galaxy/GalaxyArmCurve';
import { galaxyMapCodesOf } from '../../../../../../utils/galaxy/galaxyMapCodesOf';
import { galaxyMapOfCodes } from '../../../../../../utils/galaxy/galaxyMapOfCodes';
import type { GalaxyHiiRegion } from '../../../../@types/galaxy/GalaxyHiiRegion';
import type { GalaxyMaps } from '../../../../@types/galaxy/GalaxyMaps';
import { HII_KNOTS } from '../../../lightGuide/data/lineLight.constants';
import type { OwnQuantity } from '../@types/OwnQuantity';
import type { RedrawCells } from '../@types/RedrawCells';
import type { RedrawLayer } from '../@types/RedrawLayer';
import type { RedrawPoint } from '../@types/RedrawPoint';
import { CELL_SOURCES } from '../data/cellSources.constants';
import { REDRAW_EXCESS_SIDE, REDRAW_SIDE } from '../data/redraw.constants';
import { armExcessOf } from './arms/armExcessOf';
import { armFieldOf } from './arms/armFieldOf';
import { armStripsOf } from './arms/armStripsOf';
import { cellSourcesOf } from './cellSourcesOf';
import { copyBlocksOf } from './copyBlocksOf';
import { levelledCurves } from './arms/levelledCurves';
import { ownLayerOf } from './ownLayerOf';
import { ownTextureOf } from './ownTextureOf';
import { sampleSquare } from './sampleSquare';
import { seamWeights } from './seamWeights';

/** A code of light or dust, and one of colour in g-r (see `encodeGalaxyMap`), not yet rounded. */
const amountCode = (value: number) => 255 * Math.min(1, Math.sqrt(Math.max(0, value)));
const colourCode = (value: number) => 255 * Math.min(1, Math.max(0, (value + 0.2) / 1.6));

/** Each cell's share of the edited picture. */
function weightsOf({ x, z }: RedrawCells, at: (x: number, z: number) => number): Float32Array {
  const out = new Float32Array(x.length);
  for (let cell = 0; cell < out.length; cell++) out[cell] = at(x[cell]!, z[cell]!);
  return out;
}

/** The edited map, at the map's own precision; a cell the edit leaves alone keeps its code. */
function mixed(
  { at }: RedrawLayer,
  weights: Float32Array,
  map: GalaxyMaps['dust'],
  codeOf: (value: number) => number,
) {
  const codes = galaxyMapCodesOf(map);
  const fine = map.codes instanceof Uint16Array ? 257 : 1;
  for (let cell = 0; cell < codes.length; cell++) {
    const value = at(cell, weights[cell]!);
    if (value !== null) codes[cell] = Math.round(fine * codeOf(value)) / fine;
  }
  return galaxyMapOfCodes(codes, map.grid);
}

/**
 * The measured maps redrawn by every changed stretch from the galaxy's own picture. A cell the edit
 * does not reach stays as it was.
 */
export function blendMaps(
  maps: GalaxyMaps,
  stretches: readonly (readonly RedrawPoint[])[],
  curves: readonly GalaxyArmCurve[],
  youngShare: number,
): GalaxyMaps {
  const own = ownTextureOf(maps, youngShare);
  const levelled = levelledCurves(maps, youngShare, curves);
  const target = armFieldOf(levelled);
  const arms = armExcessOf(levelled, own.usual, own.profile);
  // How far the level moves: exactly 0 where no curve changed.
  const added = (name: OwnQuantity) =>
    sampleSquare(
      arms[name].map((value, i) => value - own.arms[name][i]!),
      REDRAW_EXCESS_SIDE,
    );
  const copiedFrom = copyBlocksOf(own, target);
  const stripFrom = armStripsOf(own.curves, curves);
  // The light maps share a grid, so a cell's sources are asked once for all four.
  const lightCells = own.cells.old;
  const dustSources = cellSourcesOf(own.cells.dust, own, target, copiedFrom, stripFrom);
  const lightSources = cellSourcesOf(lightCells, own, target, copiedFrom, stripFrom);
  const dust = ownLayerOf(own, 'dust', dustSources, added('dust'));
  const [old, young, lineLight, colour] = (['old', 'young', 'lineLight', 'colour'] as const).map(
    (name) => ownLayerOf(own, name, lightSources, added(name)),
  ) as [RedrawLayer, RedrawLayer, RedrawLayer, RedrawLayer];

  const unlike = (x: number, z: number): number =>
    dust.differs(own.cells.dust.nearest(x, z)) +
    old.differs(lightCells.nearest(x, z)) +
    young.differs(lightCells.nearest(x, z));
  const weightAt = sampleSquare(seamWeights(stretches, unlike), REDRAW_SIDE);
  // Detail is traded only as far as an arm stands there, now or before: past an arm's flanks and
  // ends the galaxy keeps its own, or a dim spot of the donor would cut a black notch in it.
  const [was, is] = [own.arms.old, arms.old].map((grid) => sampleSquare(grid, REDRAW_EXCESS_SIDE));
  const traded = (x: number, z: number): number => {
    const share = weightAt(x, z);
    if (share === 0) return 0;
    const stands = (was!(x, z) + is!(x, z)) / own.between('old', Math.hypot(x, z));
    return share * Math.min(1, stands);
  };
  const dustWeights = weightsOf(own.cells.dust, traded);
  const lightWeights = weightsOf(lightCells, traded);

  // A listed region goes where its cell's copy goes, and leaves where the picture is redrawn.
  const regionsIn = new Map<number, GalaxyHiiRegion>();
  for (const region of maps.regions) regionsIn.set(lightCells.nearest(region.x, region.z), region);
  const copied = new Map<string, GalaxyHiiRegion>();
  for (let cell = 0; cell < lightWeights.length; cell++) {
    if (lightWeights[cell]! < 0.5) continue;
    lightSources.ask(cell);
    let main = CELL_SOURCES * cell;
    for (let i = main + 1; i < CELL_SOURCES * (cell + 1); i++) {
      if (lightSources.weight[i]! > lightSources.weight[main]!) main = i;
    }
    const from = lightSources.from[main]!;
    const region = regionsIn.get(from);
    const key = `${from} ${lightSources.turn[cell]}`;
    if (!region || copied.has(key)) continue;
    const [x, z] = [lightCells.x[cell]!, lightCells.z[cell]!];
    const usualAt = (px: number, pz: number) => own.between('young', Math.hypot(px, pz));
    const gain = Math.min(
      3,
      usualAt(x, z) / Math.max(usualAt(lightCells.x[from]!, lightCells.z[from]!), 1e-6),
    );
    copied.set(key, { ...region, x, z, share: region.share * gain });
  }

  // The line light is shared between its cells and the listed regions, so both are re-shared.
  const lines = mixed(lineLight, lightWeights, maps.lineLight, amountCode);
  const flux = (map: GalaxyMaps['dust']) => {
    const codes = galaxyMapCodesOf(map);
    let sum = 0;
    for (let cell = 0; cell < codes.length; cell++) {
      sum += (codes[cell]! / 255) ** 2 * lightCells.areas[Math.floor(cell / lightCells.columns)]!;
    }
    return sum;
  };
  const shareOf = (regions: readonly GalaxyHiiRegion[]) =>
    regions.reduce((sum, region) => sum + region.share, 0);
  const perFlux = (1 - shareOf(maps.regions)) / Math.max(flux(maps.lineLight), 1e-9);
  const kept = maps.regions.filter(({ x, z }) => weightAt(x, z) < 0.5);
  const regions = [...kept, ...copied.values()]
    .sort((a, b) => b.share - a.share)
    .slice(0, HII_KNOTS);
  const total = perFlux * flux(lines) + shareOf(regions);

  return {
    ...maps,
    dust: mixed(dust, dustWeights, maps.dust, amountCode),
    old: mixed(old, lightWeights, maps.old, amountCode),
    young: mixed(young, lightWeights, maps.young, amountCode),
    lineLight: lines,
    colour: mixed(colour, lightWeights, maps.colour, colourCode),
    regions: regions.map((region) => ({ ...region, share: region.share / total })),
    curves,
  };
}
