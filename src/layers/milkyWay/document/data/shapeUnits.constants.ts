/** What one unit of each shape param is, read off `describeGalaxy` and the field model. */
export const SHAPE_UNITS = {
  /** `radius` 1 is 10 generator units of 1.6667 kpc: the disc's full extent. */
  kpcPerRadius: 50 / 3,
  /** S4G's 25.5 mag/arcsec² radius to full extent: median of 7 galaxies measured for both. */
  fullExtentPerR255: 1.18,
  /** `diskThickness` 1 is a vertical Gaussian sigma of this share of the radius. */
  sigmaZPerThickness: 0.055,
  /** Sigma of the Gaussian with the variance of sech²(z / z0), per z0. */
  sigmaPerSech2: Math.PI / Math.sqrt(12),
  /** `bulgeRadius` per unit `bulgeSize`, share of the radius. */
  bulgeRadiusPerSize: 0.34,
  /** Projected half-light radius of the drawn bulge per `bulgeRadius`, at `bulgeFalloff` 0.5. */
  bulgeReffPerRadius: 0.282,
  /** Bar half-length per unit `barStrength`, share of the radius. */
  barPerStrength: 0.42,
  /** Pitch in degrees = `pitchAtZero` + `pitchSpan` × `armWinding`. */
  pitchAtZero: 8,
  pitchSpan: 26,
  /** `diskScaleLenFrac` per light scale length over radius (see `milkyWayGalaxyParams`). */
  densityPerLightScale: 1 + 1 / 1.7,
} as const;
