import type { GpuVolume } from '../../../../@types/rendering/GpuVolume';
import type { DustVolume } from '../../volume/@types/DustVolume';
import { EDENHOFER_DUST_ENTRY } from '../../sources/edenhofer-dust';

/**
 * The glow's gain stretches the populated range over the contrast window. Never a per-tier stretch:
 * that would clamp every region voxel denser than the base level's peak.
 */
export function dustGlowVolume(volume: DustVolume): GpuVolume {
  return { ...volume, gain: 1 / EDENHOFER_DUST_ENTRY.valueCeiling };
}
