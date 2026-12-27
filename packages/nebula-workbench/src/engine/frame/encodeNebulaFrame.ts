import { DEFAULT_BLOOM_THRESHOLD } from '../../../../../src/data/defaults';
import { encodeBloom } from '../../../../../src/services/gpu/renderers/bloom/render/encode/encodeBloom';
import { drawComposite } from '../../../../../src/services/gpu/renderers/compositor/render/draw/drawComposite';
import { drawUpsample } from '../../../../../src/services/gpu/renderers/upsample/render/draw/drawUpsample';
import { drawNebula } from '../../../../../src/layers/nebulae/march/render/draw/drawNebula';
import type { GpuTimingService } from '../../../../../src/@types/gpu/timing/GpuTimingService';
import type { VolumeAccumulationPlan } from '../../../../../src/@types/rendering/VolumeAccumulationPlan';
import type { NebulaVolume } from '../../../../../src/layers/nebulae/@types/NebulaVolume';
import type { NebulaLook } from '../../../../../src/@types/data/nebula/NebulaLook';
import { toBloomPassInputs } from '../../../../../tools/utils/gpu/toBloomPassInputs';
import type { NebulaCameraMatrices } from '../../../@types/engine/NebulaCameraMatrices';
import type { NebulaPost } from '../../../@types/engine/NebulaPost';
import type { NebulaRenderers } from '../../../@types/engine/NebulaRenderers';
import type { NebulaTargets } from '../../../@types/engine/NebulaTargets';

/**
 * One frame as the app orders it: the march's sample into its retained half-res target, that
 * target over an empty HDR scene, bloom, then the tone map into `output`.
 */
export function encodeNebulaFrame(
  encoder: GPUCommandEncoder,
  frame: {
    readonly renderers: NebulaRenderers;
    readonly targets: NebulaTargets;
    readonly timing: GpuTimingService;
    readonly output: GPUTextureView;
    readonly post: NebulaPost;
    /** Null until a volume and its look are both here: the frame is then black. */
    readonly march: {
      readonly volume: NebulaVolume;
      readonly look: NebulaLook;
      readonly camera: NebulaCameraMatrices;
      readonly plan: VolumeAccumulationPlan;
    } | null;
  },
): void {
  const { renderers, targets, timing, output, post, march } = frame;
  const open = (
    view: GPUTextureView,
    slot: string | null,
    loadOp: GPULoadOp = 'clear',
  ): GPURenderPassEncoder => {
    const timestampWrites = slot === null ? undefined : timing.descriptorFor(slot);
    return encoder.beginRenderPass({
      label: `nebula-workbench:${slot ?? 'clear'}`,
      colorAttachments: [{ view, loadOp, storeOp: 'store', clearValue: [0, 0, 0, 0] }],
      ...(timestampWrites ? { timestampWrites } : {}),
    });
  };

  if (march?.plan.draw) {
    const { volume, look, camera, plan } = march;
    const { marchTex, sizePx } = targets;
    const pass = open(marchTex.createView(), 'march', plan.restart ? 'clear' : 'load');
    drawNebula(pass, renderers.nebula, {
      viewProj: camera.viewProj,
      viewportPx: [marchTex.width, marchTex.height],
      // The march target spans the canvas's frustum in fewer rows.
      pxPerRad: camera.pxPerRad * (marchTex.height / sizePx[1]),
      cameraPosWorld: camera.cameraPosWorld,
      viewSlot: 0,
      volume,
      region: null,
      regionTexture: null,
      look,
      steps: plan.inputs.steps,
      jitterIndex: plan.inputs.jitterIndex,
      weight: plan.inputs.weight,
      fade: 1,
    });
    pass.end();
  }

  const scene = open(targets.sceneTex.createView(), 'scene');
  if (march) drawUpsample(scene, renderers.over, targets.marchTex.createView());
  scene.end();

  if (post.bloom > 0) {
    encodeBloom(
      encoder,
      renderers.bloom,
      toBloomPassInputs(targets, {
        threshold: DEFAULT_BLOOM_THRESHOLD,
        strength: post.bloom,
        timestamps: timing.descriptorFor('bloom'),
      }),
    );
  }

  const tone = open(output, 'composite');
  drawComposite(tone, renderers.compositor, targets.sceneTex.createView(), 'replace', {
    exposure: post.exposure,
    curve: post.curve,
    hdrKnee: 0,
    hdrHeadroom: 0,
    film: null,
  });
  tone.end();
}
