import { GENERATED_DUST_AV } from '../../../src/layers/milkyWay/field/dust/data/generatedDustAv.constants';
import { DEFAULT_GALAXY_DUST_PARAMS } from '../../../src/layers/milkyWay/field/dust/data/defaultGalaxyDustParams';
import type { ShapeGroup } from '../@types/ShapeGroup';
import type { TypicalGalaxyValues } from '../@types/TypicalGalaxyValues';

const { heightRatio } = DEFAULT_GALAXY_DUST_PARAMS;

// The light shares are `galaxyLightDecomposition`'s rows (S4G stages). Young share and g-r of a
// spiral are the medians of the same measured documents, dust removed (Sa 9, Sb 20, Sc and Sd 12).
// SDSS as observed, dust left in, has Sa 0.68, Sb 0.62, Sc 0.46 (Shimasaku+2001 table 1). Light
// per area is visible light over R^2 against an Sb's, the Milky Way's 1: S4G's 3.6 um light with
// Bell+2003's mass per light gives an E 0.56 and an S0 0.63, and RC3's B for the same galaxies 0.63
// and 0.74. An E's and an S0's disc g-r are published ones (Shimasaku+2001).
const SPIRAL = {
  lightPerArea: 1,
  halo: 0.02,
  bulgeFlattening: 0.62,
  meanAv: GENERATED_DUST_AV.spiral,
  dustHeight: heightRatio,
  warped: true,
};
const SPHEROID = {
  halo: 0.02,
  youngShare: 0,
  dustHeight: 0.4 * heightRatio,
  warped: false,
};

export const TYPICAL_GALAXY_VALUES: Readonly<Record<ShapeGroup, TypicalGalaxyValues>> = {
  E: {
    ...SPHEROID,
    lightPerArea: 0.6,
    bulge: 0.98,
    bar: 0,
    gr: 0.83,
    bulgeGr: 0.83,
    bulgeFlattening: 1,
    // The de Vaucouleurs shells' half light at the middle effective radius drawn for ellipticals.
    bulgeRadius: 0.23,
    meanAv: GENERATED_DUST_AV.elliptical,
  },
  S0: {
    ...SPHEROID,
    lightPerArea: 0.65,
    bulge: 0.33,
    bar: 0.13,
    gr: 0.75,
    bulgeGr: 0.82,
    bulgeFlattening: 0.7,
    bulgeRadius: 0.16,
    meanAv: GENERATED_DUST_AV.lenticular,
  },
  Sa: { ...SPIRAL, bulge: 0.25, bar: 0.17, youngShare: 0.04, gr: 0.64, bulgeGr: 0.78 },
  Sb: { ...SPIRAL, bulge: 0.14, bar: 0.1, youngShare: 0.07, gr: 0.59, bulgeGr: 0.75 },
  Sc: { ...SPIRAL, bulge: 0.11, bar: 0.06, youngShare: 0.33, gr: 0.37, bulgeGr: 0.68 },
  Irr: {
    lightPerArea: 0.4,
    bulge: 0,
    bar: 0,
    halo: 0.03,
    youngShare: 0.12,
    gr: 0.5,
    bulgeGr: 0.6,
    bulgeFlattening: 0.62,
    meanAv: GENERATED_DUST_AV.irregular,
    dustHeight: 2.2 * heightRatio,
    warped: false,
  },
};
