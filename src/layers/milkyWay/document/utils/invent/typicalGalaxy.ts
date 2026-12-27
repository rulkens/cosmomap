import { MILKY_WAY_DISC_RADIUS_KPC } from '../../../../../data/milkyWay/galacticCenter';
import { classifyHubbleType } from '../../../../../services/engine/galaxyGenerator/shared/classifyHubbleType';
import type { Galaxy } from '../../../@types/galaxy/Galaxy';
import { DEFAULT_GALAXY_DUST_PARAMS } from '../../../field/dust/data/defaultGalaxyDustParams';
import { DE_VAUCOULEURS_SHELLS } from '../../../field/structure/data/deVaucouleursShells.constants';
import { EXPONENTIAL_SHELLS } from '../../../field/structure/data/exponentialShells.constants';
import { LENTICULAR_SPHEROID_SHELLS } from '../../../field/structure/data/lenticularSpheroidShells.constants';
import type { ShapeValueName } from '../../@types/ShapeValueName';
import { TYPICAL_GALAXY_VALUES } from '../../data/typicalGalaxyValues.constants';
import { bulgeShapeOfGuide } from './bulgeShapeOfGuide';
import { lineShareOf } from './lineShareOf';
import { shapeGroupOf } from '../shape/shapeGroupOf';
import { shapeSpreadOf } from '../shape/shapeSpreadOf';

/** The stars' halo: its sigma in the outer radius at the default bulge falloff. */
const HALO_RADIUS = 0.168;
const HALO_FLATTENING = 0.62;
/** The median edge-on spiral's warp (Reshetnikov & Combes 1998), edge height in the radius. */
const WARP = { height: 0.0173, start: 0.7, twist: -0.15 };
/** One Gaussian body: half-length sigma, width and height per half-length. */
const BAR = { width: 0.18, height: 0.24, along: 0.45 };

/**
 * Every value of a galaxy of `hubbleType` that needs no draw and no map: the type's measured
 * median where there is one, else `TYPICAL_GALAXY_VALUES`. Its light is for `radiusKpc`.
 */
export function typicalGalaxy(
  hubbleType: string,
  radiusKpc?: number,
): Pick<Galaxy, 'hubbleType' | 'radiusKpc' | 'disc' | 'bulge' | 'bar' | 'halo' | 'dust'> {
  const group = shapeGroupOf(hubbleType);
  const category = classifyHubbleType(hubbleType);
  const values = TYPICAL_GALAXY_VALUES[group];
  const median = (name: ShapeValueName): number => shapeSpreadOf(group, name).q[8]!;
  /** A measured length as a share of the radius, at the type's median size. */
  const share = (name: ShapeValueName): number => median(name) / median('radiusKpc');
  const radius = radiusKpc ?? median('radiusKpc');

  const light = values.lightPerArea * (radius / MILKY_WAY_DISC_RADIUS_KPC) ** 2;
  const barred = category === 'barred';
  const barShare = barred ? values.bar : 0;
  const discShare = 1 - values.bulge - barShare - values.halo;
  const height = share('disc.height');
  const lineShare = lineShareOf(values.youngShare);
  // Both spheroid tables are ratios of one length: an S0's of the disc, an elliptical's of Re.
  const spheroid =
    category === 'elliptical'
      ? DE_VAUCOULEURS_SHELLS
      : category === 'lenticular'
        ? LENTICULAR_SPHEROID_SHELLS
        : EXPONENTIAL_SHELLS;
  const shape = bulgeShapeOfGuide(
    spheroid.map(([sigma, part]) => [sigma, part, values.bulgeGr] as const),
  );
  const length = barred ? share('bar.length') : 0;
  return {
    hubbleType,
    radiusKpc: radius,
    disc: {
      // Elliptical light is all spheroid and halo.
      light: category === 'elliptical' ? 0 : (light * discShare) / (1 + lineShare),
      youngShare: values.youngShare,
      lineShare,
      gr: values.gr,
      height,
      warp: values.warped ? WARP : { ...WARP, height: 0 },
    },
    bulge: {
      light: light * values.bulge,
      radius: values.bulgeRadius ?? share('bulge.radius'),
      flattening: values.bulgeFlattening,
      gr: values.bulgeGr,
      shells: values.bulge > 0 ? shape.shells : [],
    },
    bar: {
      light: light * barShare,
      length,
      width: BAR.width * length,
      height: BAR.height * length,
      angle: 0,
      gr: barred ? values.bulgeGr : 0,
      blobs: barred ? [{ offset: 0, along: BAR.along, across: 1, polar: 1, share: 1 }] : [],
    },
    halo: { light: light * values.halo, radius: HALO_RADIUS, flattening: HALO_FLATTENING },
    dust: {
      meanAv: values.meanAv,
      height: values.dustHeight * height,
      rV: DEFAULT_GALAXY_DUST_PARAMS.rV,
    },
  };
}
