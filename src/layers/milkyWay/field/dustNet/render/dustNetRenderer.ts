import { createRenderer } from '../../../../../services/gpu/createRenderer';
import { rendererDef } from '../../../../../services/gpu/rendererDef';
import { keyed } from '../../../../../services/gpu/resources/keyed';
import { storageBuffer } from '../../../../../services/gpu/resources/storageBuffer';
import { uniformBuffer } from '../../../../../services/gpu/resources/uniformBuffer';
import { ISM_MAP_AZ } from '../../ismMap/data/ismMapAz';
import { ISM_MAP_RINGS } from '../../ismMap/data/ismMapRings';
import {
  DUST_NET_SLOTS,
  DUST_NET_SLOT_STRIDE,
  DUST_NET_WEIGHT_COUNT,
} from '../data/dustNet.constants';
import type { DustNetRenderer } from '../@types/DustNetRenderer';
import { dustNetPipeline } from './pipelines/dustNetPipeline';
import { dustNetWritePipeline } from './pipelines/dustNetWritePipeline';

/** dustNetRenderer: the 1536x512 column of the ISM map, refined from a coarser guide or given. */
export function createDustNetRenderer(device: GPUDevice): DustNetRenderer {
  const fine = ISM_MAP_AZ * ISM_MAP_RINGS;
  return createRenderer(
    device,
    rendererDef({
      label: 'dustNet',
      pipelines: {
        logColumn: dustNetPipeline('logColumn'),
        contrast: dustNetPipeline('contrast'),
        inputs: dustNetPipeline('inputs'),
        convIn: dustNetPipeline('convIn'),
        convHidden: dustNetPipeline('convHidden'),
        convOut: dustNetPipeline('convOut'),
        refine: dustNetPipeline('refine'),
        write: dustNetWritePipeline(),
      },
      resources: {
        weights: storageBuffer(DUST_NET_WEIGHT_COUNT * 4),
        params: uniformBuffer(DUST_NET_SLOTS * DUST_NET_SLOT_STRIDE),
        writeParams: uniformBuffer(48),
        // `hidden*`: six vec4 per cell of the largest coarse level; the rest one f32 per texel.
        work: keyed((name) => ({
          buffer: storageBuffer(name.startsWith('hidden') ? (fine / 4) * 6 * 16 : fine * 4),
        })),
        results: keyed(() => ({
          column: storageBuffer(fine * 4, { copySource: true }),
          // The column itself where a measured map arrives at the ISM map's size.
          guide: storageBuffer(fine * 4),
        })),
      },
    }),
  );
}
