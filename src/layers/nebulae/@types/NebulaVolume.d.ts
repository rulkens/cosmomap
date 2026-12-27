import type { PlacedVolume } from '../../../@types/rendering/PlacedVolume';
import type { NebulaVolumeSidecar } from './NebulaVolumeSidecar';

/** A nebula pyramid as its slot commits it: the texture and how its codes decode. */
export type NebulaVolume = PlacedVolume & Pick<NebulaVolumeSidecar, 'emission' | 'extinction'>;
