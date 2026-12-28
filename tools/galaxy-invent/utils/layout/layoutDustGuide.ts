import { smoothstep } from '../../../../src/utils/math/smoothstep';
import { DONOR_GUIDE } from '../../../../src/layers/milkyWay/field/guideDonor/data/donorGuide.constants';
import { layoutNoise } from './layoutNoise';
import { layoutCloudField } from './layoutCloudField';
import type { GalaxyDustGuide } from '../../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';
import type { GalaxyDiscLayout } from '../../@types/layout/GalaxyDiscLayout';

/** Power spectrum slope of dust columns: LMC -2.4, SMC -2.0, NGC 4449 -2.8, IC 10 -2.25. */
const DUST_SLOPE = -2.4;

/** The layout's dust as the refiner's log-polar guide, out to the disc's edge. */
export function layoutDustGuide({
  dust,
  holes,
}: Pick<GalaxyDiscLayout, 'dust' | 'holes'>): GalaxyDustGuide {
  const { rings: RINGS, seed } = dust;
  /** Displacement enough to fray an outline, disc units. */
  const fray = (x: number, z: number, salt: number): number =>
    dust.fray *
    (0.04 * (layoutNoise(x * 14, z * 14, seed + salt) - 0.5) +
      0.018 * (layoutNoise(x * 45, z * 45, seed + salt + 1) - 0.5));
  // Three azimuths a ring: the shape the refiner's doublings turn into the ISM map's.
  const AZ = 3 * RINGS;
  const column = new Float32Array(AZ * RINGS);
  for (let ring = 0; ring < RINGS; ring++) {
    const radius = DONOR_GUIDE.rMin ** (1 - (ring + 0.5) / RINGS);
    for (let az = 0; az < AZ; az++) {
      const angle = ((az + 0.5) * 2 * Math.PI) / AZ;
      // Bent before any shape is read, so no cloud or cavity has a drawn outline.
      const px = radius * Math.cos(angle);
      const pz = radius * Math.sin(angle);
      const x = px + fray(px, pz, 11);
      const z = pz + fray(px, pz, 23);
      let sum = 0;
      for (const blob of dust.blobs) {
        const dx = x - blob.x;
        const dz = z - blob.z;
        // Past five sigma a blob adds nothing, and a flocculent disc has ninety of them.
        if (Math.abs(dx) > 5 * blob.major || Math.abs(dz) > 5 * blob.major) continue;
        const along = (dx * Math.cos(blob.angle) + dz * Math.sin(blob.angle)) / blob.major;
        const across = (dz * Math.cos(blob.angle) - dx * Math.sin(blob.angle)) / blob.minor;
        sum += blob.share * Math.exp(-0.5 * (along * along + across * across));
      }
      for (const hole of holes) {
        const d = Math.hypot(x - hole.x, z - hole.z) / hole.radius;
        // Ramps a radius wide, floor to swept-up rim: the refiner sharpens whatever it is given.
        const emptied = 0.2 + 0.8 * smoothstep(0.2, 1.4, d);
        sum *= emptied * (1 + 0.6 * Math.exp(-(((d - 1.25) / 0.45) ** 2)));
      }
      const clouds = dust.lumpiness && layoutCloudField(x, z, seed, DUST_SLOPE);
      column[ring * AZ + az] = sum * Math.exp(dust.lumpiness * clouds);
    }
  }
  return { az: AZ, rings: RINGS, column, coverage: new Float32Array(AZ * RINGS).fill(1) };
}
