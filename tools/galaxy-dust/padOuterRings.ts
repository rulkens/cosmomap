import type { GalaxyDustColumnMap } from '../@types/galaxyStructure/GalaxyDustColumnMap';

/** The map with its last ring repeated outward, so sampling at radius 1 meets no empty border. */
export function padOuterRings(map: GalaxyDustColumnMap, extra = 16): GalaxyDustColumnMap {
  const { az, rings, rMin, rMax, column } = map;
  const out = new Float32Array(az * (rings + extra));
  out.set(column);
  for (let n = 0; n < extra; n++) out.set(column.subarray(az * (rings - 1)), az * (rings + n));
  const grown = Math.exp((extra * Math.log(rMax / rMin)) / rings);
  return { az, rings: rings + extra, rMin, rMax: rMax * grown, column: out };
}
