import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyMeasure } from '../@types/GalaxyMeasure';
import type { GalaxyMeasureName } from '../@types/GalaxyMeasureName';
import { degToRad } from '../../../src/utils/math/degToRad';
import { radToDeg } from '../../../src/utils/math/radToDeg';
import { armPitchOf } from '../utils/armPitchOf';
import { withArmPitch } from '../utils/arms/withArmPitch';
import { withArmStrength } from '../utils/arms/withArmStrength';
import { withArmWidth } from '../utils/arms/withArmWidth';
import { armStrengthOf } from '../utils/armStrengthOf';
import { armWidthOf } from '../utils/armWidthOf';
import { editGalaxy } from '../utils/editGalaxy';
import { scaleLengthOf } from '../utils/scaleLengthOf';

// A bulge without shells or a bar without blobs has no shape to draw, so light cannot be added.
const bulge = (galaxy: Galaxy, value: number): number | null =>
  galaxy.bulge.shells.length > 0 ? value : null;
const bar = (galaxy: Galaxy, value: number): number | null =>
  galaxy.bar.blobs.length > 0 ? value : null;

/** Every slider and read-out of a galaxy. Lengths cross from shares of the radius to kpc here. */
export const GALAXY_MEASURES: Readonly<Record<GalaxyMeasureName, GalaxyMeasure>> = {
  radiusKpc: {
    unit: 'kpc',
    read: (g) => g.radiusKpc,
    write: (g, v) => editGalaxy(g, 'radiusKpc', v),
  },
  'disc.scaleLength': { unit: 'kpc', read: scaleLengthOf, write: null },
  'disc.height': {
    unit: 'kpc',
    read: (g) => g.disc.height * g.radiusKpc,
    write: (g, v) => editGalaxy(g, 'disc.height', v / g.radiusKpc),
  },
  'disc.youngShare': {
    unit: '%',
    read: (g) => 100 * g.disc.youngShare,
    write: (g, v) => editGalaxy(g, 'disc.youngShare', v / 100),
  },
  'disc.lineShare': {
    unit: '%',
    read: (g) => 100 * g.disc.lineShare,
    write: (g, v) => editGalaxy(g, 'disc.lineShare', v / 100),
  },
  'disc.gr': { unit: 'mag', read: (g) => g.disc.gr, write: (g, v) => editGalaxy(g, 'disc.gr', v) },
  // The angle the disc's edge stands off the plane, as seen from the centre.
  'disc.warp.angle': {
    unit: '°',
    read: (g) => radToDeg(Math.atan(g.disc.warp.height)),
    write: (g, v) => editGalaxy(g, 'disc.warp', { ...g.disc.warp, height: Math.tan(degToRad(v)) }),
  },
  'disc.warp.twist': {
    unit: '°',
    read: (g) => radToDeg(g.disc.warp.twist),
    write: (g, v) => editGalaxy(g, 'disc.warp', { ...g.disc.warp, twist: degToRad(v) }),
  },
  'bulge.light': {
    unit: '× Milky Way',
    read: (g) => bulge(g, g.bulge.light),
    write: (g, v) => editGalaxy(g, 'bulge.light', v),
  },
  'bulge.radius': {
    unit: 'kpc',
    read: (g) => bulge(g, g.bulge.radius * g.radiusKpc),
    write: (g, v) => editGalaxy(g, 'bulge.radius', v / g.radiusKpc),
  },
  'bulge.flattening': {
    unit: 'ratio',
    read: (g) => bulge(g, g.bulge.flattening),
    write: (g, v) => editGalaxy(g, 'bulge.flattening', v),
  },
  'bulge.gr': {
    unit: 'mag',
    read: (g) => bulge(g, g.bulge.gr),
    write: (g, v) => editGalaxy(g, 'bulge.gr', v),
  },
  'bulge.lightShare': {
    unit: 'ratio',
    read: (g) => {
      const total = g.disc.light + g.bulge.light + g.bar.light + g.halo.light;
      return total > 0 ? bulge(g, g.bulge.light / total) : null;
    },
    write: null,
  },
  'bar.light': {
    unit: '× Milky Way',
    read: (g) => bar(g, g.bar.light),
    write: (g, v) => editGalaxy(g, 'bar.light', v),
  },
  'bar.length': {
    unit: 'kpc',
    read: (g) => bar(g, g.bar.length * g.radiusKpc),
    write: (g, v) => editGalaxy(g, 'bar.length', v / g.radiusKpc),
  },
  'bar.width': {
    unit: 'kpc',
    read: (g) => bar(g, g.bar.width * g.radiusKpc),
    write: (g, v) => editGalaxy(g, 'bar.width', v / g.radiusKpc),
  },
  'bar.height': {
    unit: 'kpc',
    read: (g) => bar(g, g.bar.height * g.radiusKpc),
    write: (g, v) => editGalaxy(g, 'bar.height', v / g.radiusKpc),
  },
  'bar.angle': {
    unit: '°',
    read: (g) => bar(g, radToDeg(g.bar.angle)),
    write: (g, v) => editGalaxy(g, 'bar.angle', degToRad(v)),
  },
  'bar.gr': {
    unit: 'mag',
    read: (g) => bar(g, g.bar.gr),
    write: (g, v) => editGalaxy(g, 'bar.gr', v),
  },
  'arms.count': {
    unit: 'arms',
    read: (g) => g.arms.filter((curve) => curve.kind === 'arm').length || null,
    write: null,
  },
  'arms.pitch': { unit: '°', read: (g) => armPitchOf(g.arms), write: withArmPitch },
  'arms.strength': {
    unit: '%',
    read: (g) => {
      const strength = armStrengthOf(g.arms);
      return strength === null ? null : 100 * strength;
    },
    write: (g, v) => withArmStrength(g, v / 100),
  },
  'arms.width': {
    unit: 'kpc',
    read: (g) => {
      const width = armWidthOf(g.arms);
      return width === null ? null : width * g.radiusKpc;
    },
    write: (g, v) => withArmWidth(g, v / g.radiusKpc),
  },
  'dust.meanAv': {
    unit: 'mag',
    read: (g) => g.dust.meanAv,
    write: (g, v) => editGalaxy(g, 'dust.meanAv', v),
  },
  'dust.height': {
    unit: 'kpc',
    read: (g) => g.dust.height * g.radiusKpc,
    write: (g, v) => editGalaxy(g, 'dust.height', v / g.radiusKpc),
  },
  'dust.rV': {
    unit: 'ratio',
    read: (g) => g.dust.rV,
    write: (g, v) => editGalaxy(g, 'dust.rV', v),
  },
};
