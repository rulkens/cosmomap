import type { GalaxyMap } from '../../../../@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../../@types/galaxy/GalaxyMapGrid';
import { galaxyMapSizeOf } from '../../../../utils/galaxy/galaxyMapSizeOf';
import type { GalaxyDocument } from '../@types/GalaxyDocument';
import type { ValueCheck } from '../@types/ValueCheck';
import { DEFAULT_GALAXY_LOOK } from '../data/defaultGalaxyLook.constants';
import { galaxyValueNames } from './galaxyValueNames';
import { CENTRAL_GAUSSIAN_COUNT } from '../../field/lightGuide/data/centralGaussianCount.constants';
import { HUBBLE_TYPE } from '../data/hubbleType.constants';
import { GALAXY_RANGES } from '../data/galaxyRanges.constants';
import { LOOK_RANGES } from '../data/lookRanges.constants';
import { checkMapGrid } from './check/checkMapGrid';
import { checkValue } from './check/checkValue';
import { failCheck } from './check/failCheck';
import { oneOf } from './check/oneOf';
import { checkRanges } from './ranges/checkRanges';

const optional =
  (shape: unknown): ValueCheck =>
  (value, path) => {
    if (value !== undefined) checkValue(value, shape, path);
  };

const nullable =
  (shape: unknown): ValueCheck =>
  (value, path) => {
    if (value !== null) checkValue(value, shape, path);
  };

const mapShape: ValueCheck = (value, path) => {
  const { grid, codes } = (value ?? {}) as Partial<GalaxyMap>;
  checkMapGrid(grid, `${path}.grid`);
  const { width, height } = galaxyMapSizeOf(grid!);
  if (!(codes instanceof Uint8Array || codes instanceof Uint16Array)) {
    failCheck(`${path}.codes`, 'a typed array expected');
  }
  if (codes.length !== width * height) {
    failCheck(path, `${width * height} cells expected, ${codes.length} found`);
  }
};

const CURVE = {
  id: '',
  look: nullable(''),
  kind: oneOf('arm', 'spur', 'filament', 'barLane'),
  parent: nullable(''),
  significance: 0,
  nodes: [{ angle: 0, radius: 0, width: 0, contrast: 0 }],
};

const hubbleType: ValueCheck = (value, path) => {
  if (typeof value !== 'string' || !HUBBLE_TYPE.test(value)) {
    failCheck(path, `a Hubble type such as 'SBb', 'S0' or 'Irr' expected, ${String(value)} found`);
  }
};

const GALAXY = {
  id: '',
  name: '',
  hubbleType,
  seed: 0,
  radiusKpc: 0,
  disc: {
    light: 0,
    youngShare: 0,
    lineShare: 0,
    gr: 0,
    height: 0,
    warp: { height: 0, start: 0, twist: 0 },
    armOld: optional(0),
  },
  bulge: {
    light: 0,
    radius: 0,
    flattening: 0,
    gr: 0,
    shells: [{ sigma: 0, share: 0, gr: 0 }],
  },
  bar: {
    light: 0,
    length: 0,
    width: 0,
    height: 0,
    angle: 0,
    gr: 0,
    blobs: [{ offset: 0, along: 0, across: 0, polar: 0, share: 0 }],
  },
  halo: { light: 0, radius: 0, flattening: 0 },
  arms: [CURVE],
  dust: { meanAv: 0, height: 0, rV: 0 },
  maps: {
    dust: mapShape,
    old: mapShape,
    young: mapShape,
    lineLight: mapShape,
    colour: mapShape,
    regions: [{ x: 0, z: 0, share: 0, radiusPc: 0 }],
    edge: { radius: 0, beyond: oneOf('fades', 'continues') },
    curves: [CURVE],
    file: nullable({ name: '', wideBits: 0 }),
  },
};

const LOOK = {
  ...DEFAULT_GALAXY_LOOK,
  model: oneOf('map', 'field', 'sprites'),
};

const VIEW = {
  exposure: optional(0),
  colourStrength: optional(0),
  whiteBalanceK: optional(0),
  tint: optional(0),
  saturation: optional(0),
  contrast: optional(0),
  vignette: optional(0),
};

const gridName = (grid: GalaxyMapGrid): string =>
  grid.kind === 'square'
    ? `square ${grid.size}`
    : `polar ${grid.columns} x ${grid.rings} from ${grid.rMin}`;

/** Ids must be single and parents among them, never in a circle; returns each curve by id. */
function curvesById(
  curves: GalaxyDocument['galaxy']['arms'],
  path: string,
): ReadonlyMap<string, GalaxyDocument['galaxy']['arms'][number]> {
  const byId = new Map<string, (typeof curves)[number]>();
  curves.forEach((curve, i) => {
    if (byId.has(curve.id)) failCheck(`${path}[${i}].id`, `${curve.id} is used twice`);
    byId.set(curve.id, curve);
  });
  curves.forEach(({ parent }, i) => {
    if (parent !== null && !byId.has(parent)) {
      failCheck(`${path}[${i}].parent`, `${parent} is not another curve of the list`);
    }
  });
  curves.forEach(({ id, nodes }, i) => {
    if (nodes.length < 2)
      failCheck(`${path}[${i}].nodes`, `2 or more expected, ${nodes.length} found`);
    const seen = new Set([id]);
    for (let at = byId.get(id)!.parent; at !== null; at = byId.get(at)!.parent) {
      if (seen.has(at)) failCheck(`${path}[${i}].parent`, `${at} leads back to itself`);
      seen.add(at);
    }
  });
  return byId;
}

/**
 * Throws an Error naming the first value of a document that is missing or wrong, e.g.
 * `maps.dust: 16 cells expected, 3 found`.
 */
export function checkGalaxyDocument(document: GalaxyDocument): void {
  const { galaxy, look, view } = document;
  checkValue(galaxy, GALAXY, '');

  const inMaps = curvesById(galaxy.maps.curves, 'maps.curves');
  curvesById(galaxy.arms, 'arms');
  galaxy.arms.forEach(({ look }, i) => {
    if (look !== null && !inMaps.has(look)) {
      failCheck(`arms[${i}].look`, `${look} is not in maps.curves`);
    }
  });

  checkValue(
    galaxy.sources,
    Object.fromEntries(
      galaxyValueNames(galaxy).map((name) => [
        name,
        { kind: oneOf('measured', 'published', 'typical', 'invented', 'edited'), from: '' },
      ]),
    ),
    'sources',
  );
  checkRanges(galaxy, GALAXY_RANGES);
  // The light maps are read cell by cell together; the dust map is read on its own.
  const { old, young, lineLight, colour } = galaxy.maps;
  for (const [name, { grid }] of Object.entries({ young, lineLight, colour })) {
    if (gridName(grid) !== gridName(old.grid)) {
      failCheck(`maps.${name}.grid`, `${gridName(old.grid)} as maps.old, ${gridName(grid)} found`);
    }
  }
  const parts = galaxy.bulge.shells.length + galaxy.bar.blobs.length;
  if (parts > CENTRAL_GAUSSIAN_COUNT) {
    failCheck(
      'bulge.shells and bar.blobs',
      `${CENTRAL_GAUSSIAN_COUNT} or fewer together expected, ${parts} found`,
    );
  }
  checkValue(look, LOOK, 'look');
  checkRanges(look, LOOK_RANGES, 'look');
  optional(VIEW)(view, 'view');
}
