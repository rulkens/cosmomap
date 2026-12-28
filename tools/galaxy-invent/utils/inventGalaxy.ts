import { classifyHubbleType } from '../../../src/services/engine/galaxyGenerator/shared/classifyHubbleType';
import { encodeGalaxyMap } from '../../../src/utils/galaxy/encodeGalaxyMap';
import { degToRad } from '../../../src/utils/math/degToRad';
import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyBar } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyBar';
import type { GalaxyMaps } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyMaps';
import type { GalaxyValueName } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyValueName';
import { DONOR_GUIDE } from '../../../src/layers/milkyWay/field/guideDonor/data/donorGuide.constants';
import { inventIrregularLight } from './donor/inventIrregularLight';
import { inventSpiralDonor } from './donor/inventSpiralDonor';
import type { GalaxyLightGuide } from '../../../src/layers/milkyWay/field/lightGuide/@types/GalaxyLightGuide';
import { galaxyMapsOf } from './galaxyMapsOf';
import { ellipticalLayout } from './layout/ellipticalLayout';
import { irregularLayout } from './layout/irregularLayout';
import { layoutDustGuide } from './layout/layoutDustGuide';
import { lenticularLayout } from './layout/lenticularLayout';
import { LIGHT_MAP_MEASURED_TO } from '../../../src/layers/milkyWay/field/lightGuide/data/lightMap.constants';
import { INVENTED_SHAPE_LIMITS } from '../data/inventedShapeLimits.constants';
import type { GalaxyDraw } from '../@types/GalaxyDraw';
import type { GalaxyLibrary } from '../@types/GalaxyLibrary';
import type { ShapeValueName } from '../../../src/layers/milkyWay/document/@types/ShapeValueName';
import { bulgeShapeOfGuide } from './bulgeShapeOfGuide';
import { discValuesOfGuide } from './discValuesOfGuide';
import { inventedArmsOf } from './arms/inventedArmsOf';
import { galaxyValueNames } from '../../../src/layers/milkyWay/document/utils/galaxyValueNames';
import { layoutMaps } from './layoutMaps';
import { lineShareOf } from './lineShareOf';
import { shapeGroupOf } from './shape/shapeGroupOf';
import { sersicIndexOf } from './sersicIndexOf';
import { sersicShellRows } from './sersicShellRows';
import { shapeSpreadOf } from './shape/shapeSpreadOf';
import { typicalGalaxy } from './typicalGalaxy';
import { unpaintedMaps } from '../../../src/layers/milkyWay/document/utils/invent/unpaintedMaps';

/** The grid of a map laid out here. */
const GRID = {
  kind: 'polar',
  columns: DONOR_GUIDE.az,
  rings: DONOR_GUIDE.rings,
  rMin: DONOR_GUIDE.rMin,
} as const;
/** `maps.curves` is apart: it is the arms, stated wherever they are. */
const MAP_NAMES = [
  'maps.dust',
  'maps.old',
  'maps.young',
  'maps.lineLight',
  'maps.colour',
  'maps.regions',
  'maps.edge',
] as const;

/**
 * A galaxy nobody measured: what `draw` states, maps borrowed from a measured galaxy (irregulars),
 * laid out (lenticulars, ellipticals) or left to be painted from its arms (spirals), and the type's
 * typical values for the rest.
 */
export function inventGalaxy(
  hubbleType: string,
  seed: number,
  draw: GalaxyDraw,
  library: GalaxyLibrary,
): Galaxy {
  const category = classifyHubbleType(hubbleType);
  const disced = category === 'spiral' || category === 'barred';
  const group = shapeGroupOf(hubbleType);
  const size =
    disced && draw.radiusKpc !== undefined
      ? Math.max(
          draw.radiusKpc,
          shapeSpreadOf(group, 'radiusKpc').q[INVENTED_SHAPE_LIMITS.leastRadiusQuantile]!,
        )
      : draw.radiusKpc;
  const typical = typicalGalaxy(hubbleType, size);
  const { radiusKpc, halo } = typical;
  const invented = new Map<GalaxyValueName, string>([['hubbleType', 'asked for']]);
  const mark = (from: string, ...names: GalaxyValueName[]) => {
    for (const name of names) invented.set(name, from);
  };
  const drawn = (value: ShapeValueName, name: GalaxyValueName, per = 1): number | undefined => {
    const stated = draw[value];
    if (stated === undefined) return undefined;
    mark('drawn', name);
    return stated / per;
  };
  drawn('radiusKpc', 'radiusKpc');
  if (size !== draw.radiusKpc) mark('the least S4G spirals reach (2.5th percentile)', 'radiusKpc');

  const height = drawn('disc.height', 'disc.height', radiusKpc) ?? typical.disc.height;
  const warpAngle = drawn('disc.warp.angle', 'disc.warp');
  const twist = drawn('disc.warp.twist', 'disc.warp');
  const warp = {
    ...typical.disc.warp,
    ...(warpAngle !== undefined && { height: Math.tan(degToRad(warpAngle)) }),
    ...(twist !== undefined && { twist: degToRad(twist) }),
  };
  // An elliptical has no bulge to draw: its spheroid is the whole galaxy, sized by its radius.
  const bulgeRadius =
    category === 'elliptical' ? undefined : drawn('bulge.radius', 'bulge.radius', radiusKpc);
  const total = typical.disc.light + typical.bulge.light + typical.bar.light + halo.light;

  let youngShare = typical.disc.youngShare;
  let gr = typical.disc.gr;
  let meanAv = typical.dust.meanAv;
  let bulge = { ...typical.bulge, radius: bulgeRadius ?? typical.bulge.radius };
  let bar: GalaxyBar = typical.bar;
  let bulgeShare = typical.bulge.light / total;
  let barShare = typical.bar.light / total;
  let arms: Galaxy['arms'] = [];
  let maps: GalaxyMaps;
  /** An irregular's colour and young share are its guide's; a spiral keeps its type's. */
  const lightFrom = (guide: GalaxyLightGuide, from: string) => {
    ({ youngShare, gr } = discValuesOfGuide(guide));
    mark(from, 'disc.youngShare', 'disc.lineShare', 'disc.gr', ...MAP_NAMES, 'maps.curves');
  };

  if (disced) {
    const barred = category === 'barred';
    const donor = inventSpiralDonor(library.donors, barred, seed);
    const from = `donor ${donor.id}`;
    const guideBar = barred ? donor.bar : undefined;
    const stated = drawn('bar.length', 'bar.length', radiusKpc) ?? bar.length;
    const reach = group === 'Sc' ? 'late' : 'early';
    const length = barred ? Math.max(stated, INVENTED_SHAPE_LIMITS.leastBarLength[reach]) : stated;
    arms = inventedArmsOf({
      seed,
      hubbleType,
      bar: barred ? { angle: guideBar?.angle ?? bar.angle, length } : null,
      armCount: draw['arms.count'],
      pitch: draw['arms.pitch'],
    });
    maps = unpaintedMaps(arms);
    mark('painted from its arms', ...MAP_NAMES);
    mark('drawn from the arm statistics', 'maps.curves', 'arms');
    mark(from, 'dust.meanAv');
    meanAv = donor.dustAv * donor.dustScale;

    const guideBulge = donor.bulge;
    if (guideBulge && guideBulge.shells.length > 0) {
      const shape = bulgeShapeOfGuide(guideBulge.shells);
      bulge = { ...bulge, gr: shape.gr, shells: shape.shells };
      bulgeShare = guideBulge.share;
      mark(from, 'bulge.light', 'bulge.gr', 'bulge.shells');
    }
    if (length !== stated) mark('the least a strong bar has (Erwin 2005)', 'bar.length');
    if (category === 'barred') {
      const { width, height, blobs, mostShare } = INVENTED_SHAPE_LIMITS.bar;
      bar = { ...bar, length, width: width * length, height: height * length, blobs };
      barShare = Math.min(guideBar?.share ?? barShare, mostShare);
      mark('the measured barred documents', 'bar.light', 'bar.width', 'bar.height', 'bar.blobs');
      if (guideBar) {
        bar = { ...bar, angle: guideBar.angle, gr: guideBar.gr };
        mark(from, 'bar.angle', 'bar.gr');
      }
    }
  } else if (category === 'irregular') {
    const guide = inventIrregularLight(library.irregulars, seed);
    const layout = irregularLayout(seed);
    maps = galaxyMapsOf(guide, layoutDustGuide(layout), [], { seed, radiusKpc });
    lightFrom(guide, 'an irregular from the library');
    mark('the irregular layout', 'maps.dust');
    meanAv = layout.dust.av ?? meanAv;
  } else {
    const { least, most } = INVENTED_SHAPE_LIMITS.lenticularEffective;
    const scale =
      draw['disc.scaleLength'] === undefined
        ? shapeSpreadOf(group, 'disc.scaleLength').q[8]! / shapeSpreadOf(group, 'radiusKpc').q[8]!
        : draw['disc.scaleLength'] / radiusKpc;
    // An exponential's half light is within 1.68 scale lengths.
    const effective = Math.min(most, Math.max(least, 1.68 * scale));
    const layout =
      category === 'lenticular' ? lenticularLayout(seed, effective) : ellipticalLayout(seed);
    const capped = category === 'lenticular' && 1.68 * scale > most;
    const held = capped ? ', its disc held inside the map' : '';
    const from = `the ${category} layout`;
    const laid = layoutMaps(layout, GRID);
    maps = {
      ...laid,
      lineLight: encodeGalaxyMap(new Float32Array(GRID.columns * GRID.rings), GRID, 'light'),
      regions: [],
      // As a measured galaxy's: from further out, the flat disc ends in a round outline.
      edge: { radius: LIGHT_MAP_MEASURED_TO, beyond: 'continues' },
      curves: arms,
      file: null,
    };
    mark(from, ...MAP_NAMES, 'maps.curves', 'dust.meanAv');
    mark(from + held, 'maps.old');
    const dusty = layout !== null && layout.dust.blobs.length > 0;
    meanAv = dusty ? (layout.dust.av ?? meanAv) : 0;
    youngShare = 0;
    if (category === 'elliptical') {
      // Compact to puffed up.
      const roll = (Math.imul(seed ^ 0x512e, 0x9e3779b1) >>> 0) / 4294967296;
      const radius = (typical.bulge.radius * (0.18 + 0.2 * roll)) / 0.28;
      const index = sersicIndexOf(radius * radiusKpc);
      bulge = {
        ...bulge,
        radius,
        shells: bulgeShapeOfGuide(sersicShellRows(index, 0)).shells,
        // Hubble's class is ten times the flattening.
        flattening: 1 - Number(hubbleType.slice(1)) / 10,
      };
      mark('rolled from the seed', 'bulge.radius');
      mark('the Sersic index of its luminosity (Graham & Guzmán 2003)', 'bulge.shells');
      mark('the class asked for', 'bulge.flattening');
    } else {
      const { radiusPerScale, sersic } = INVENTED_SHAPE_LIMITS.lenticularBulge;
      bulge = {
        ...bulge,
        radius: (radiusPerScale * effective) / 1.68,
        shells: bulgeShapeOfGuide(sersicShellRows(sersic, 0)).shells,
      };
      mark(`the NIRS0S lenticulars${held}`, 'bulge.radius');
      mark('the NIRS0S lenticulars', 'bulge.shells');
    }
  }

  const young = drawn('disc.youngShare', 'disc.youngShare', 100);
  if (young !== undefined) mark('predicted from the drawn young share', 'disc.lineShare');
  youngShare = young ?? youngShare;
  gr = drawn('disc.gr', 'disc.gr') ?? gr;
  meanAv = drawn('dust.meanAv', 'dust.meanAv') ?? meanAv;

  const stated = drawn('bulge.lightShare', 'bulge.light');
  bulgeShare = stated ?? bulgeShare;
  const { leastShare, mostShare } = INVENTED_SHAPE_LIMITS.lenticularBulge;
  const held = Math.min(mostShare, Math.max(leastShare, bulgeShare));
  if (category === 'lenticular' && held !== bulgeShare) {
    bulgeShare = held;
    mark('held to the bulge shares measured in lenticulars', 'bulge.light');
  }
  const lineShare = lineShareOf(youngShare);
  const haloShare = halo.light / total;
  const galaxy = {
    id: `invented-${hubbleType}-${seed}`,
    name: `Invented ${hubbleType}`,
    hubbleType,
    seed,
    radiusKpc,
    disc: {
      light:
        category === 'elliptical'
          ? 0
          : (total * Math.max(0, 1 - bulgeShare - barShare - haloShare)) / (1 + lineShare),
      youngShare,
      lineShare,
      gr,
      height,
      warp,
    },
    bulge: { ...bulge, light: total * bulgeShare },
    bar: { ...bar, light: total * barShare },
    halo,
    arms,
    dust: { ...typical.dust, meanAv, height: (typical.dust.height / typical.disc.height) * height },
    maps,
  };
  const sources = Object.fromEntries(
    galaxyValueNames(galaxy).map((name) => {
      const from = invented.get(name);
      return [
        name,
        from === undefined
          ? { kind: 'typical', from: `typical ${hubbleType}` }
          : { kind: 'invented', from },
      ];
    }),
  ) as Galaxy['sources'];
  return { ...galaxy, sources };
}
