import type { Galaxy } from '../../../../@types/galaxy/Galaxy';
import type { MapBrightnessPart } from '../../@types/MapBrightnessPart';
import { decodeGalaxyMap } from '../../../../../../utils/galaxy/decodeGalaxyMap';
import { galaxyMapAreaMean } from '../../../../../../utils/galaxy/galaxyMapAreaMean';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { erf } from '../../../../../../utils/math/erf';
import { ROUNDEST_HALO } from '../../data/roundestHalo.constants';

/** Optical depth per magnitude of A_V. */
const TAU_PER_MAG = 0.4 * Math.LN10;

/** The galaxy's light as a few concentric Gaussians, for its brightness from any side. */
export function mapBrightnessOf(galaxy: Galaxy): MapBrightnessPart[] {
  const { disc, bulge, bar, halo, dust, maps } = galaxy;
  const outerRadius = unitsOfKpc(galaxy.radiusKpc);
  const clear = { tau: 0, inDust: 0, floorSine: 1 };
  const part = (light: number, radial: number, polar: number): MapBrightnessPart => ({
    light,
    radial,
    polar,
    ...clear,
  });
  const parts = [
    ...bulge.shells.map((shell) => {
      const radial = shell.sigma * bulge.radius * outerRadius;
      return part(bulge.light * shell.share, radial, bulge.flattening * radial);
    }),
    ...bar.blobs.map((blob) =>
      part(
        bar.light * blob.share,
        Math.sqrt(blob.along * bar.length * blob.across * bar.width) * outerRadius,
        blob.polar * bar.height * outerRadius,
      ),
    ),
    part(
      halo.light,
      halo.radius * outerRadius,
      halo.radius * outerRadius * Math.min(halo.flattening, ROUNDEST_HALO),
    ),
  ];
  if (disc.light > 0) {
    // The Gaussian with the disc's own light-weighted mean surface brightness: its effective
    // area is (integral of I)^2 over the integral of I^2, read off the maps.
    // One grid for both populations, as `mapLightOf` reads them.
    const young = decodeGalaxyMap(maps.young, 'light');
    const squares = decodeGalaxyMap(maps.old, 'light').map(
      (old, cell) => ((1 - disc.youngShare) * old + disc.youngShare * young[cell]!) ** 2,
    );
    const mapArea = maps.old.grid.kind === 'square' ? 4 : Math.PI;
    const meanSquare = galaxyMapAreaMean(squares, maps.old.grid);
    // Maps nothing has painted hold no light: there is no disc to weigh.
    if (meanSquare > 0) {
      const radial = Math.sqrt(mapArea / meanSquare / (4 * Math.PI)) * outerRadius;
      parts.push({
        light: disc.light,
        radial,
        polar: disc.height * outerRadius,
        tau: TAU_PER_MAG * dust.meanAv,
        inDust: erf(dust.height / (disc.height * Math.SQRT2)),
        floorSine: (dust.height * outerRadius) / radial,
      });
    }
  }
  return parts.filter((p) => p.light > 0);
}
