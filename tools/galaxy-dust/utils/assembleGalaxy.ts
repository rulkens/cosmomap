import type { GalaxyCurve } from '../../../src/@types/galaxy/GalaxyCurve';
import type { GalaxyMap } from '../../../src/@types/galaxy/GalaxyMap';
import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyValueName } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import type { GalaxyLibrary } from '../../../src/layers/milkyWay/document/@types/GalaxyLibrary';
import type { GalaxyReadoutName } from '../../../src/layers/milkyWay/document/@types/GalaxyReadoutName';
import { GALAXY_MEASURES } from '../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { galaxyValueNames } from '../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { inventGalaxy } from '../../../src/layers/milkyWay/document/utils/invent/inventGalaxy';
import { lineShareOf } from '../../../src/layers/milkyWay/document/utils/invent/lineShareOf';
import { typicalGalaxy } from '../../../src/layers/milkyWay/document/utils/invent/typicalGalaxy';
import { classifyHubbleType } from '../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { namedCurves } from '../../../src/utils/galaxy/structure/curves/namedCurves';
import { degToRad } from '../../../src/utils/math/degToRad';
import type { GalaxyMeasurement } from '../@types/GalaxyMeasurement';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import type { StatedBar } from '../@types/StatedBar';
import { ageCentralLight } from './ageCentralLight';
import { centralLight } from './centralLight';
import { barGaussians, bulgeGaussians } from './centreGaussians';
import { fittedGaussians } from './fittedGaussians';
import { lightAtLuminosity } from './lightAtLuminosity';
import { lineLightFromMaps } from './lineLightFromMaps';
import { mapOnGrid } from './mapOnGrid';
import { mergeMeasurements } from './mergeMeasurements';
import { routedMeasurements } from './routedMeasurements';
import { splitCentre } from './splitCentre';
import { withStatedBar } from './withStatedBar';
import { withoutEmptyParts } from './withoutEmptyParts';
import { youngByColour } from './youngByColour';

/** A starburst disc without arms, which its seeded type would draw as an Sb (M82 is an I0). */
const TYPE_OF: Readonly<Record<string, string>> = { m82: 'Irr' };
/**
 * Photos no maps come from: a dwarf resolved into its stars paints a speckled plate (c51, c57, c70), and
 * no survey has a usable cutout of c5 and c12.
 */
const NO_PHOTO_MAPS: ReadonlySet<string> = new Set(['c5', 'c12', 'c51', 'c57', 'c70']);
/** The median main arms of a multi-armed spiral (`INVENTED_ARMS.multiCounts`). */
const STEEP_ARMS = 3;
/** Today's presets of the measured galaxies all draw with this one. */
const SEED = 1;
/** How far a measurement may stand from what the assembled galaxy reads before it is reported. */
const DISAGREES = 0.2;
/** The Milky Way's inner kiloparsecs form few stars; its reconstruction paints them young. */
const MILKY_WAY_OLD_KPC = { from: 1.5, to: 3.5 };
const COMPARED = ['disc.scaleLength', 'bulge.lightShare', 'arms.count', 'arms.pitch'] as const;

/**
 * A galaxy from the measurement files of one, keyed by file name. Per value: measured, else
 * published, else typical for its type; a map nobody measured is a donor's. A measured
 * `luminosity` sets the total light. `report` says what
 * was not measured and what disagrees.
 */
export function assembleGalaxy(
  id: string,
  seed: {
    readonly name?: string;
    readonly hubbleType?: string;
    readonly bar?: StatedBar;
    readonly youngShare?: number;
  },
  files: Readonly<Record<string, GalaxyMeasurements>>,
  library: GalaxyLibrary,
): {
  readonly galaxy: Galaxy;
  readonly report: readonly string[];
  /** The assembled galaxy's central light over its source picture's; 1 without a picture. */
  readonly centre: number;
} {
  const routed = routedMeasurements(
    NO_PHOTO_MAPS.has(id) ? { ...files, 'spheroid.json': {} } : files,
  );
  const fitted = routed['centre.json'] ?? {};
  const merged = mergeMeasurements(withoutEmptyParts(routed));
  const valueOf = <T>(name: keyof GalaxyMeasurements) => merged.get(name)?.value as T | undefined;
  const { name } = seed;
  const hubbleType = TYPE_OF[id] ?? valueOf<string>('hubbleType') ?? seed.hubbleType;
  if (!name) throw new Error(`${id}: no name in the seeds`);
  if (!hubbleType) throw new Error(`${id}: no Hubble type in the files or the seeds`);

  const radiusKpc = valueOf<number>('radiusKpc') ?? typicalGalaxy(hubbleType).radiusKpc;
  // A steep disc's arms are drawn by type: its own seed, so that no two share them.
  const photo = files['photoLight.json']?.['maps.old']?.value as GalaxyMap | undefined;
  const steep =
    routed['inclined.json'] !== undefined ||
    (photo?.grid.kind === 'polar' && photo.grid.columns === 1);
  const galaxySeed = steep ? [...id].reduce((hash, c) => 31 * hash + c.charCodeAt(0), 0) : SEED;
  const base = inventGalaxy(
    hubbleType,
    galaxySeed,
    {
      radiusKpc,
      // A lenticular laid out here takes its published disc's size.
      'disc.scaleLength': valueOf('disc.scaleLength'),
      // A steep disc's arms cannot be seen: many weak ones claim less than its type's count,
      // which draws a bold pair.
      'arms.count': steep ? STEEP_ARMS : valueOf('arms.count'),
      'arms.pitch': valueOf('arms.pitch'),
    },
    library,
  );

  /** A measured number in the galaxy's own terms; `total` is what a share of light is of. */
  const scaled = (measurement: GalaxyMeasurement, total: number): unknown => {
    const { value, unit } = measurement;
    if (typeof value !== 'number') return value;
    if (unit === 'kpc') return value / radiusKpc;
    if (unit === 'pc') return value / (radiusKpc * 1000);
    if (unit === 'degrees') return degToRad(value);
    return unit === 'share' && total > 0 ? value * total : value;
  };
  const sources: Partial<Record<GalaxyValueName, Galaxy['sources'][GalaxyValueName]>> = {
    ...base.sources,
  };
  const taken = (field: GalaxyValueName, total = 0): unknown => {
    const measurement = merged.get(field);
    if (!measurement) return undefined;
    const { kind, from } = measurement.source;
    sources[field] = { kind, from };
    // Only a part's light is a share of the whole; every other share is already the galaxy's.
    return scaled(measurement, field.endsWith('.light') ? total : 0);
  };
  const part = <P extends 'disc' | 'bulge' | 'bar' | 'halo' | 'dust'>(
    key: P,
    total: number,
  ): Galaxy[P] =>
    Object.fromEntries(
      Object.entries(base[key]).map(([field, typical]) => [
        field,
        taken(`${key}.${field}` as GalaxyValueName, total) ?? typical,
      ]),
    ) as Galaxy[P];

  // A steep disc's trace that found no arm says nothing about the arms: its type's are drawn.
  const found = merged.get('arms');
  const traced =
    steep && (found?.value as readonly unknown[] | undefined)?.length === 0 ? undefined : found;
  const frame = traced?.source.frameRadiusKpc ?? radiusKpc;
  const curves = (traced?.value as readonly GalaxyCurve[] | undefined)?.map((curve) => ({
    ...curve,
    nodes: curve.nodes.map((node) => ({
      ...node,
      radius: (node.radius * frame) / radiusKpc,
      width: (node.width * frame) / radiusKpc,
    })),
  }));
  let arms = curves ? namedCurves(curves) : base.arms;
  if (traced) sources.arms = { kind: traced.source.kind, from: traced.source.from };

  sources['maps.curves'] = sources.arms;

  const measuredMap = <K extends Exclude<keyof Galaxy['maps'], 'file'>>(
    key: K,
  ): Galaxy['maps'][K] => (taken(`maps.${key}`) as Galaxy['maps'][K] | undefined) ?? base.maps[key];
  const maps = {
    dust: measuredMap('dust'),
    old: measuredMap('old'),
    young: measuredMap('young'),
    lineLight: measuredMap('lineLight'),
    colour: measuredMap('colour'),
    regions: measuredMap('regions'),
    edge: measuredMap('edge'),
    curves: arms,
    file: null,
  };
  if (!merged.has('maps.lineLight') && merged.has('maps.young')) {
    const lines = lineLightFromMaps(maps.young, maps.dust, SEED, radiusKpc);
    Object.assign(maps, lines);
    const source = { kind: 'typical', from: 'predicted from young light and dust' } as const;
    sources['maps.lineLight'] = sources['maps.regions'] = source;
  }
  // The renderer reads these by the old map's cell number: finer old light takes them along.
  maps.colour = mapOnGrid(maps.colour, maps.old.grid);
  maps.lineLight = mapOnGrid(maps.lineLight, maps.old.grid);

  const typicalTotal = base.disc.light + base.bulge.light + base.bar.light + base.halo.light;
  const halo = part('halo', typicalTotal);
  const bulge = part('bulge', typicalTotal);
  const bar = part('bar', typicalTotal);
  let disc = part('disc', typicalTotal);
  if (!merged.has('disc.lineShare')) {
    disc = { ...disc, lineShare: lineShareOf(disc.youngShare) };
    sources['disc.lineShare'] = { kind: 'typical', from: 'predicted from the young share' };
  }
  const armOld = taken('disc.armOld') as number | undefined;
  if (armOld !== undefined) disc = { ...disc, armOld };
  // Without a measured disc light the parts share the type's total and the disc takes the rest.
  if (!merged.has('disc.light') && base.disc.light > 0) {
    const rest = typicalTotal - bulge.light - bar.light - halo.light;
    disc = { ...disc, light: Math.max(0, rest) / (1 + disc.lineShare) };
  }
  // A bar the owner drew on a type without one takes the shape of its barred sister type's.
  const barShape = ['spiral', 'lenticular'].includes(classifyHubbleType(hubbleType))
    ? typicalGalaxy(`SB${hubbleType.slice(1)}`, radiusKpc).bar
    : base.bar;
  // Without a picture of the disc there is nothing a typical centre would be drawn over. The
  // Milky Way's is a reconstruction, whose bar no split tells from its disc: nothing new is taken.
  // Maps a fit states, not a picture, hold the disc alone: the bulge is stated beside them.
  const pictured = merged.has('maps.old') && !routed['inclined.json']?.['maps.old'];
  const split =
    pictured && disc.light > 0
      ? splitCentre(
          { disc, bulge, bar, halo, maps },
          {
            fitted,
            barShape,
            sources: (id === 'milky-way' ? {} : sources) as Galaxy['sources'],
          },
        )
      : { parts: { disc, bulge, bar, halo, maps }, sources: {} };
  Object.assign(sources, split.sources);
  let centre = 1;
  if (pictured && disc.light > 0) {
    const reach = Math.max(0.3, 1.2 * split.parts.bar.length);
    const picture = centralLight(maps, disc, fittedGaussians(fitted), reach);
    const drawn = [...barGaussians(split.parts.bar), ...bulgeGaussians(split.parts.bulge)];
    centre = centralLight(split.parts.maps, split.parts.disc, drawn, reach) / picture;
  }
  let { parts } = split;
  if (seed.bar) {
    parts = withStatedBar(parts, seed.bar, barShape, radiusKpc);
    const source = { kind: 'published', from: seed.bar.from } as const;
    for (const key of Object.keys(parts.bar)) sources[`bar.${key}` as GalaxyValueName] = source;
  }
  const unscaled = {
    id,
    name,
    hubbleType,
    seed: galaxySeed,
    radiusKpc,
    arms,
    dust: part('dust', 0),
    ...parts,
  };
  if (id === 'milky-way') {
    const { from, to } = MILKY_WAY_OLD_KPC;
    Object.assign(unscaled, ageCentralLight(unscaled, from, to));
  }
  // Last, over every move of old light: none of it is left bluer than old stars are.
  const coloured = youngByColour(unscaled.disc, unscaled.maps);
  const youngShare = seed.youngShare ?? coloured.disc.youngShare;
  let recounted = { ...unscaled.disc, youngShare };
  if (!merged.has('disc.lineShare')) {
    const lineShare = lineShareOf(recounted.youngShare);
    // The disc's light and its lines' together stay what they were.
    const light = (recounted.light * (1 + recounted.lineShare)) / (1 + lineShare);
    recounted = { ...recounted, light, lineShare };
  }
  // A held share was such a raise when it was taken.
  if (seed.youngShare !== undefined || youngShare > unscaled.disc.youngShare) {
    const { from } = sources['disc.youngShare']!;
    sources['disc.youngShare'] = {
      ...sources['disc.youngShare']!,
      from: `${from}; and the light bluer than an old disc's`,
    };
  }
  Object.assign(unscaled, { disc: recounted, maps: { ...unscaled.maps, ...coloured.maps } });
  // The galaxy's own total: the files above state only how it divides.
  const luminosity = valueOf<number>('luminosity');
  let galaxy = unscaled;
  if (luminosity) {
    galaxy = lightAtLuminosity(unscaled, luminosity, valueOf<number>('dimming'));
    const { from } = merged.get('luminosity')!.source;
    for (const field of ['disc.light', 'bulge.light', 'bar.light', 'halo.light'] as const) {
      sources[field] = { ...sources[field]!, from: `${sources[field]!.from}; total from ${from}` };
    }
  }
  for (const field of ['hubbleType', 'radiusKpc'] as const) {
    const source =
      field === 'hubbleType' && TYPE_OF[id]
        ? ({ kind: 'published', from: 'its classification as I0' } as const)
        : merged.get(field)?.source;
    sources[field] = source
      ? { kind: source.kind, from: source.from }
      : field === 'hubbleType'
        ? { kind: 'published', from: 'the seeds' }
        : { kind: 'typical', from: `typical ${hubbleType}` };
  }
  const assembled = {
    ...galaxy,
    sources: Object.fromEntries(
      galaxyValueNames(galaxy).map((field) => [field, sources[field]!]),
    ) as Galaxy['sources'],
  };

  const report: string[] = [];
  for (const kind of ['typical', 'invented'] as const) {
    const names = galaxyValueNames(assembled).filter(
      (field) => assembled.sources[field].kind === kind,
    );
    if (names.length > 0) report.push(`${kind}: ${names.join(' ')}`);
  }
  const category = classifyHubbleType(hubbleType);
  if (category !== 'barred' && assembled.bar.light > 0 && merged.has('bar.light')) {
    report.push(`${hubbleType}, but its centre measures a bar`);
  }
  for (const readout of COMPARED) {
    const stated = valueOf<number>(readout);
    const read = GALAXY_MEASURES[readout].read(assembled);
    if (stated === undefined || read === null) continue;
    if (Math.abs(read / stated - 1) > DISAGREES) {
      const { kind } = merged.get(readout)!.source;
      report.push(`${readout}: ${kind} ${stated}, the galaxy reads ${Number(read.toPrecision(3))}`);
    }
  }
  return { galaxy: assembled, report, centre };
}
