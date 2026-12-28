import { compilePipeline } from '../../../../../../../packages/shared/src/services/gpu/pipelines/compilePipeline';
import type { JobFn } from '../../../../../../@types/rendering/JobFn';
import { ready } from '../../../../../../services/gpu/ready';
import { ensureBufferBytes } from '../../../../../../services/gpu/resources/ensureBufferBytes';
import { readbackThroughStaging } from '../../../../../../services/gpu/resources/readbackThroughStaging';
import SHADER from '../../../../../../services/gpu/shaders/milkyWay/dustPatches/flow.wesl?static';
import { runTask } from '../../../../../../services/taskPool/runTask';
import { writeUniformBuffer } from '../../../../../../utils/gpu/writeUniformBuffer';
import type { DrawnArmsRequest } from '../../../drawnArms/@types/DrawnArmsRequest';
import type { DrawnArmsRenderer } from '../../../drawnArms/@types/DrawnArmsRenderer';
import { packPainting } from '../../../drawnArms/paint/packPainting';
import { encodePaint } from '../../../drawnArms/render/encode/encodePaint';
import { describeArms } from '../../../drawnArms/utils/describeArms';
import { fetchPaintTemplates } from '../../../drawnArms/utils/fetchPaintTemplates';
import type { GeneratedMaps } from '../../../../@types/galaxy/GeneratedMaps';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import { DUST_PATCHES_DRAFT_COARSE } from '../../data/dustPatches.constants';
import { dustPatchesBlocksOf } from '../../utils/dustPatchesBlocksOf';
import { dustPatchesSideOf } from '../../utils/dustPatchesSideOf';
import { encodeAmounts } from '../encode/encodeAmounts';
import { encodeDetail } from '../encode/encodeDetail';
import { encodeDrawnCodes } from '../encode/encodeDrawnCodes';
import { encodeFlow } from '../encode/encodeFlow';
import { encodeLight } from '../encode/encodeLight';
import { loadDustPatchesLibrary } from './loadDustPatchesLibrary';
import { runDustPatches } from './runDustPatches';

/**
 * Drawn arms to a galaxy's maps. `coarse` 1 paints the picture at 100 pc a cell and quilts it; 2 is
 * the draft: half the side over a flat pattern, so each ring holds the same light, colour and dust
 * and only fine detail is missing. One finished call at a time per renderer; drafts may overlap it.
 */
export const generateDrawnMaps: JobFn<
  DustPatchesDef,
  [DrawnArmsRenderer, DrawnArmsRequest, { coarse: 1 | typeof DUST_PATCHES_DRAFT_COARSE }],
  GeneratedMaps
> = async (net, painter, request, { coarse }) => {
  const { radiusKpc, seed } = request;
  const side = dustPatchesSideOf(radiusKpc) / coarse;
  const quilted = coarse === 1;
  const { device, resources } = net;
  // The library loads beside the painting: a first visit would otherwise wait for one, then the other.
  const library = quilted ? loadDustPatchesLibrary(net) : null;
  const [templates] = await Promise.all([
    fetchPaintTemplates(),
    ...[...Object.values(painter.pipelines), ...Object.values(net.pipelines)].map(
      (spec) => compilePipeline(device, spec).promise,
    ),
  ]);
  const packed = packPainting(describeArms(request, templates), radiusKpc);
  const writeParams = () =>
    writeUniformBuffer(device, resources.maps, SHADER.structs.MapsParams.uniform, {
      side,
      radiusKpc,
    });
  // Each encoder's painting and params are written and submitted with no await between, so calls that
  // overlap cannot overwrite each other's shared buffers.
  const paint = (encoder: GPUCommandEncoder) => {
    encodePaint(encoder, ready(device, painter)!, packed, side);
    writeParams();
    return painter.resources.picture.current!;
  };
  if (quilted) {
    const encoder = device.createCommandEncoder({ label: 'galaxy:drawnFlow' });
    const painted = paint(encoder);
    const kept = ensureBufferBytes(device, resources.picture, side * side * 32);
    encoder.copyBufferToBuffer(painted, 0, kept, 0, side * side * 32);
    encodeFlow(encoder, ready(device, net)!, painted, side);
    device.queue.submit([encoder.finish()]);
    await library;
    await runDustPatches(net, dustPatchesBlocksOf({ side, seed }), side);
  }

  const cells = side * side;
  const words = (await readbackThroughStaging(
    device,
    resources.readback,
    (encoder) => {
      const picture = quilted ? resources.picture.current! : paint(encoder);
      if (quilted) writeParams();
      const maps = ready(device, net)!;
      encodeDetail(encoder, maps, side, quilted);
      encodeAmounts(encoder, maps, picture, side, coarse);
      encodeLight(encoder, maps, picture, side, coarse);
      encodeDrawnCodes(encoder, maps, picture, request, side);
      encoder.copyBufferToBuffer(resources.codes.current!, 0, resources.readback, 0, cells * 12);
    },
    (mapped) => new Uint32Array(mapped.slice(0, cells * 12)),
  ))!;
  return runTask('drawnMaps', words, side, request);
};
