import type { GpuVolume } from '../../../../@types/rendering/GpuVolume';
import type { DustVolume } from '../../volume/@types/DustVolume';
import { EDENHOFER_DUST_ENTRY } from '../../sources/edenhofer-dust';

/**
 * The slot's pyramid as the glow marches it: a copy with the glow's gain. Dividing by the populated
 * range's ceiling stretches it over the contrast window; at gain 1 the codes all sit under t 0.06,
 * so contrast 1.05 cut the whole map and the slider flipped the glow off instead of thinning it.
 * The gain must not be a per-tier stretch: the codes are on the native peak's scale, so that would
 * clamp every region voxel denser than the base level's peak.
 */
export function dustGlowVolume(volume: DustVolume): GpuVolume {
  return { ...volume, gain: 1 / EDENHOFER_DUST_ENTRY.valueCeiling };
}
