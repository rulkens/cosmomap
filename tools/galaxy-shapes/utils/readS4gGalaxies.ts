import { SHAPE_UNITS } from '../../../src/layers/milkyWay/document/data/shapeUnits.constants';
import type { ShapeGroup } from '../../../src/layers/milkyWay/document/@types/ShapeGroup';
import type { ShapeGalaxy } from '../@types/ShapeGalaxy';
import { galaxyKey } from './galaxyKey';
import { readShapeTable } from './readShapeTable';

/** Flatter outlines than this are too inclined for bar, bulge and scale measurements. */
const MAX_ELLIPTICITY = 0.6;

const num = (cell: string | undefined): number => (cell ? Number(cell) : NaN);
/** Arcsec at a distance in Mpc. */
const kpcOf = (arcsec: number, mpc: number): number => (arcsec * mpc * Math.PI) / 648;

/** RC3 T to group, as `shapeGroupOf` does for type strings. */
const groupOfT = (t: number): ShapeGroup =>
  t <= -3.5 ? 'E' : t <= 0.5 ? 'S0' : t <= 2.5 ? 'Sa' : t <= 4.5 ? 'Sb' : t <= 8.4 ? 'Sc' : 'Irr';

/** Every S4G galaxy with a distance, its measured shape in each param's unit, by `galaxyKey`. */
export function readS4gGalaxies(): Map<string, ShapeGalaxy> {
  const s4g = new Map<string, ShapeGalaxy>();
  for (const row of readShapeTable('s4gSample')) {
    const [t, r, d] = [num(row.TT), num(row.amaj), num(row.Dmean)];
    if (!Number.isFinite(t + r + d)) continue;
    const extent = r * SHAPE_UNITS.fullExtentPerR255;
    const kpc = kpcOf(extent, d);
    s4g.set(galaxyKey(row.Name!), {
      group: groupOfT(t),
      extent,
      kpc,
      ellipticity: num(row.ell),
      pa: num(row.PA),
      values: t <= -3.5 ? {} : { radiusKpc: kpc },
    });
  }
  // The disc's own outline, deeper and better centred than the catalogue's.
  for (const row of readShapeTable('s4gDecompositions', 'J_ApJS_219_4_galaxies')) {
    const galaxy = s4g.get(galaxyKey(row.Name!));
    if (!galaxy || !row.Ell) continue;
    galaxy.ellipticity = num(row.Ell);
    galaxy.pa = num(row.PA);
  }

  const components = new Map<string, Record<string, string>[]>();
  for (const row of readShapeTable('s4gDecompositions', 'J_ApJS_219_4_table7')) {
    const id = galaxyKey(row.Name!);
    components.set(id, [...(components.get(id) ?? []), row]);
  }
  for (const [id, parts] of components) {
    const galaxy = s4g.get(id);
    if (!galaxy) continue;
    /** An angular length on the sky, kpc, at this galaxy's distance. */
    const kpc = (arcsec: string | undefined): number => (num(arcsec) * galaxy.kpc) / galaxy.extent;
    const edge = parts.find((part) => part.C === 'Z' && part.Fn === 'edgedisk');
    if (edge) {
      galaxy.values['disc.height'] = kpc(edge.hz2) * SHAPE_UNITS.sigmaPerSech2;
      galaxy.values['disc.scaleLength'] = kpc(edge.hr2);
      continue;
    }
    if (!(galaxy.ellipticity <= MAX_ELLIPTICITY)) continue;
    const disc = parts.find((part) => part.C === 'D' && part.Fn === 'expdisk');
    if (disc) galaxy.values['disc.scaleLength'] = kpc(disc.hr3);
    const bulge = parts.find((part) => part.C === 'B' && part.Fn === 'sersic');
    if (galaxy.group === 'S0') {
      galaxy.values['bulge.lightShare'] = bulge ? num(bulge.f1) : 0;
    } else if (bulge && galaxy.group !== 'E') {
      galaxy.values['bulge.radius'] = kpc(bulge.Re);
    }
  }

  for (const row of readShapeTable('s4gFeatures', 'J_A_A_582_A86_table2')) {
    const galaxy = s4g.get(galaxyKey(row.Name!));
    if (galaxy) galaxy.classification = row.Class;
    if (row.Type !== 'bar' || !galaxy || !(galaxy.ellipticity <= MAX_ELLIPTICITY)) continue;
    // Deprojected in the disc plane from the angle to the disc's major axis.
    const angle = ((num(row.PA) - galaxy.pa) * Math.PI) / 180;
    const length =
      num(row.sma) * Math.hypot(Math.cos(angle), Math.sin(angle) / (1 - galaxy.ellipticity));
    if (Number.isFinite(length)) {
      galaxy.values['bar.length'] = (length * galaxy.kpc) / galaxy.extent;
    }
  }
  for (const row of readShapeTable('s4gPitchAngles')) {
    const galaxy = s4g.get(galaxyKey(row.Galaxy!));
    const pitch = Math.abs(num(row.Pmedian));
    if (galaxy && Number.isFinite(pitch)) galaxy.values['arms.pitch'] = pitch;
  }
  return s4g;
}
