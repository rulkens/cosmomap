import type { GalaxyMap } from '../../../../@types/galaxy/GalaxyMap';
import type { GalaxyMapGrid } from '../../../../@types/galaxy/GalaxyMapGrid';
import type { GalaxyDocument } from '../@types/GalaxyDocument';
import type { ValueCheck } from '../@types/ValueCheck';
import { DEFAULT_GALAXY_LOOK } from '../data/defaultGalaxyLook.constants';
import { galaxyValueNames } from './galaxyValueNames';
import { CENTRAL_GAUSSIAN_COUNT } from '../../field/lightGuide/data/centralGaussianCount.constants';
import { HUBBLE_TYPE } from '../data/hubbleType.constants';
import { GALAXY_RANGES } from '../data/galaxyRanges.constants';
import { LOOK_RANGES } from '../data/lookRanges.constants';
import { checkRanges } from './ranges/checkRanges';

// A shape is a sample of what is wanted: 0 a finite number, '' a string, false a boolean, a
// one-item array a list of that item, an object every key of it, a function its own check.
function fail(path: string, message: string): never {
  throw new Error(`${path}: ${message}`);
}

function check(value: unknown, shape: unknown, path: string): void {
  if (typeof shape === 'function') return (shape as ValueCheck)(value, path);
  if (value === undefined) fail(path, 'missing');
  if (Array.isArray(shape)) {
    if (!Array.isArray(value)) fail(path, 'a list expected');
    if (shape.length > 0) value.forEach((item, i) => check(item, shape[0], `${path}[${i}]`));
    return;
  }
  if (typeof shape === 'object') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      fail(path, 'an object expected');
    }
    for (const [key, inner] of Object.entries(shape as object)) {
      check((value as Record<string, unknown>)[key], inner, path ? `${path}.${key}` : key);
    }
    return;
  }
  if (typeof value !== typeof shape)
    fail(path, `a ${typeof shape} expected, ${String(value)} found`);
  if (typeof shape === 'number' && !Number.isFinite(value)) fail(path, 'not a finite number');
}

const oneOf =
  (...values: readonly unknown[]): ValueCheck =>
  (value, path) => {
    if (!values.includes(value)) {
      fail(path, `one of ${values.join(', ')} expected, ${String(value)} found`);
    }
  };

const optional =
  (shape: unknown): ValueCheck =>
  (value, path) => {
    if (value !== undefined) check(value, shape, path);
  };

const nullable =
  (shape: unknown): ValueCheck =>
  (value, path) => {
    if (value !== null) check(value, shape, path);
  };

const mapShape: ValueCheck = (value, path) => {
  check(
    value,
    { grid: { kind: oneOf('polar', 'square') }, bytes: '', bits: optional(oneOf(16)) },
    path,
  );
  const { grid, bytes, bits } = value as GalaxyMap;
  const square = grid.kind === 'square';
  check(grid, square ? { size: 0 } : { columns: 0, rings: 0, rMin: 0 }, `${path}.grid`);
  const cells = square ? grid.size ** 2 : grid.columns * grid.rings;
  let found: number;
  try {
    found = atob(bytes).length;
  } catch {
    fail(path, 'not base64');
  }
  const size = bits === 16 ? 2 * cells : cells;
  if (found !== size) fail(path, `${size} bytes expected, ${found} found`);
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
    fail(path, `a Hubble type such as 'SBb', 'S0' or 'Irr' expected, ${String(value)} found`);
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
  },
};

const SPIRAL_RECIPE = {
  armCount: 0,
  armWinding: 0,
  armFalloff: 0,
  armEdgeVar: 0,
  armClump: 0,
  armWave: 0,
  armStart: 0,
  armAges: [0],
  asymSeed: 0,
  clumpSeed: 0,
  waveSeed: 0,
};

const armsRecipe: ValueCheck = (value, path) => {
  check(value, { kind: oneOf('curves', 'spiral') }, path);
  if ((value as { kind: string }).kind === 'spiral') check(value, SPIRAL_RECIPE, path);
};

const LOOK = {
  ...DEFAULT_GALAXY_LOOK,
  model: oneOf('map', 'field', 'sprites'),
  recipe: { ...DEFAULT_GALAXY_LOOK.recipe, arms: armsRecipe },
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
    if (byId.has(curve.id)) fail(`${path}[${i}].id`, `${curve.id} is used twice`);
    byId.set(curve.id, curve);
  });
  curves.forEach(({ parent }, i) => {
    if (parent !== null && !byId.has(parent)) {
      fail(`${path}[${i}].parent`, `${parent} is not another curve of the list`);
    }
  });
  curves.forEach(({ id, nodes }, i) => {
    if (nodes.length < 2) fail(`${path}[${i}].nodes`, `2 or more expected, ${nodes.length} found`);
    const seen = new Set([id]);
    for (let at = byId.get(id)!.parent; at !== null; at = byId.get(at)!.parent) {
      if (seen.has(at)) fail(`${path}[${i}].parent`, `${at} leads back to itself`);
      seen.add(at);
    }
  });
  return byId;
}

/**
 * A preset file's galaxy, look and view. It fills in only a missing `look.map.stars`; else an
 * Error names the first value that is missing or wrong, e.g.
 * `maps.dust: 12288 bytes expected, 12000 found`.
 */
export function parseGalaxyDocument(text: string): GalaxyDocument {
  const parsed = JSON.parse(text) as { version?: unknown; galaxy?: unknown; look?: unknown };
  if (parsed?.version !== 6) fail('version', `${String(parsed?.version)} found, only 6 is read`);
  check(parsed.galaxy, GALAXY, '');
  const document = parsed as GalaxyDocument;
  const { galaxy } = document;

  const inMaps = curvesById(galaxy.maps.curves, 'maps.curves');
  curvesById(galaxy.arms, 'arms');
  galaxy.arms.forEach(({ look }, i) => {
    if (look !== null && !inMaps.has(look)) {
      fail(`arms[${i}].look`, `${look} is not in maps.curves`);
    }
  });

  check(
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
      fail(`maps.${name}.grid`, `${gridName(old.grid)} as maps.old, ${gridName(grid)} found`);
    }
  }
  const parts = galaxy.bulge.shells.length + galaxy.bar.blobs.length;
  if (parts > CENTRAL_GAUSSIAN_COUNT) {
    fail(
      'bulge.shells and bar.blobs',
      `${CENTRAL_GAUSSIAN_COUNT} or fewer together expected, ${parts} found`,
    );
  }
  // Documents saved before the look had `stars` open with the default points.
  const map = (parsed.look as { map?: { stars?: unknown } } | undefined)?.map;
  if (map) map.stars ??= DEFAULT_GALAXY_LOOK.map.stars;
  check(parsed.look, LOOK, 'look');
  checkRanges(document.look, LOOK_RANGES, 'look');
  optional(VIEW)((parsed as GalaxyDocument).view, 'view');
  return document;
}
