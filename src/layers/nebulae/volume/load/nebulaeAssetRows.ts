import type { AssetWiringRow } from '../../../../@types/loading/AssetWiringRow';
import type { NearGate } from '../../../../@types/loading/NearGate';
import type { NebulaeAssetKey } from '../../@types/NebulaeAssetKey';
import type { NebulaeRuntime } from '../../@types/NebulaeRuntime';
import type { VolumePyramidRequest } from '../../../../@types/data/volume/VolumePyramidRequest';
import { PILLARS_OF_CREATION_ENTRY } from '../../sources/pillars-of-creation';
import { NEBULA_BASE_LEVEL_BY_TIER } from '../data/nebulaBaseLevelByTier.constants';

const NEAR: NearGate = { band: 'pillars', edge: 'out', lead: 1.2, release: 2 };

/**
 * The Layer's asset rows: the nebula pyramid, loaded while the Layer is on and the camera near its
 * band, and the march's jitter mask under the same demand. The pyramid gates the Layer's fade, so
 * nothing fades in before it.
 */
export function nebulaeAssetRows(
  runtime: NebulaeRuntime,
): readonly AssetWiringRow<unknown, unknown, NebulaeAssetKey>[] {
  return [
    {
      key: PILLARS_OF_CREATION_ENTRY.id,
      slot: runtime.volume,
      req: ({ tier }): VolumePyramidRequest => ({
        binBaseName: PILLARS_OF_CREATION_ENTRY.binBaseName,
        baseLevel: NEBULA_BASE_LEVEL_BY_TIER[tier],
      }),
      demand: { near: NEAR },
      priority: 91, // loads only near the nebula, 1.7 kpc from home
      gates: 'nebulae',
    },
    {
      key: 'nebula-jitter-mask',
      slot: runtime.jitterMaskSlot,
      req: () => undefined,
      demand: { shown: 'nebulae', near: NEAR },
      priority: 93, // 64 KB, the next free rung
    },
  ];
}
