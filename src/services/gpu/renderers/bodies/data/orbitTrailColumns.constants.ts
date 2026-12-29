/** One record per field of `ORBIT_TRAIL_VERTEX_LAYOUT` (`OrbitInstance` in `orbitTrail/io.wesl`): the numbers one trail takes in each column. */
export const ORBIT_TRAIL_COLUMNS = {
  params: { floats: 4 },
  phase: { floats: 4 },
  nearClip: { floats: 3 },
  tangentClip: { floats: 3 },
  radialClip: { floats: 3 },
  arc: { floats: 4 },
  nearKm: { floats: 3 },
  tangentKm: { floats: 3 },
  radialKm: { floats: 3 },
  gapPx: { floats: 4 },
} as const;
