import { destroyedRenderers } from '../../../../../services/gpu/destroyedRenderers';
import { runTask } from '../../../../../services/taskPool/runTask';
import type { JobFn } from '../../../../../@types/rendering/JobFn';
import type { MapDrawDef } from '../../mapModel/frame/@types/MapDrawDef';
import { STAR_BLOCK_SIDE, STAR_BLOCK_SLOPES } from '../../data/starBlock.constants';

// Built once, whichever renderer asks first.
let block: ReturnType<typeof runTask<'starBlock'>> | null = null;

/**
 * The star block into the Map renderer's texture. It arrives after the galaxy:
 * until then the texture reads zero, which the composite leaves unchanged.
 */
export const writeStarBlock: JobFn<MapDrawDef, [], void> = async (field) => {
  let texels;
  try {
    texels = await (block ??= runTask('starBlock'));
  } catch (error) {
    block = null; // the next Map entry builds it again
    console.warn('[galaxyField] the star block was not built', error);
    return;
  }
  if (destroyedRenderers.has(field)) return;
  field.device.queue.writeTexture(
    { texture: field.resources.starBlockTexture },
    texels as GPUAllowSharedBufferSource,
    { bytesPerRow: STAR_BLOCK_SIDE * 2, rowsPerImage: STAR_BLOCK_SIDE },
    [STAR_BLOCK_SIDE, STAR_BLOCK_SIDE, STAR_BLOCK_SLOPES ** 2],
  );
};
