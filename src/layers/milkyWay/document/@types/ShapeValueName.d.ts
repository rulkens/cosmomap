/**
 * A galaxy value with measured statistics, named as the model design names it
 * (`docs/superpowers/specs/2026-12-22-galaxy-model-architecture-design.md` §1), in real units.
 */
export type ShapeValueName =
  | 'radiusKpc' // full extent of the disc
  | 'disc.scaleLength' // of the light, kpc
  | 'disc.height' // vertical Gaussian sigma, kpc
  | 'bulge.radius' // projected half-light radius, kpc
  | 'bulge.lightShare' // of the whole galaxy, 0..1
  | 'bar.length' // half-length, kpc
  | 'arms.pitch' // degrees
  | 'arms.count'
  | 'disc.warp.angle' // degrees at the edge
  | 'disc.warp.twist' // degrees the line of nodes has turned at the edge
  | 'disc.youngShare' // percent of the disc's light
  | 'disc.gr' // g-r of the disc, mag
  | 'dust.meanAv' // mag, face-on
  | 'globulars.count';
