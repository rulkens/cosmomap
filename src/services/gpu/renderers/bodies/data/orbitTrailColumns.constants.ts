/** One record per field of `ORBIT_TRAIL_VERTEX_LAYOUT` (`OrbitInstance` in `orbitTrail/io.wesl`): the numbers one trail takes in each column. */
export const ORBIT_TRAIL_COLUMNS = {
  params: { floats: 4 },
  phase: { floats: 4 },
  cc: { floats: 3 },
  ac: { floats: 3 },
  bc: { floats: 3 },
  arc: { floats: 2 },
  occCentre: { floats: 3 },
  occMajor: { floats: 3 },
  occMinor: { floats: 3 },
  gapPx: { floats: 4 },
} as const;
