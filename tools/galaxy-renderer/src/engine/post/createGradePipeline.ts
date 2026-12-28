/**
 * createGradePipeline — the tool-only grade's two passes (`shaders/tools/galaxyRenderer/grade/`):
 * one on the HDR scene before the tone curve, one on the composited picture after it. `encodePost`
 * skips each at its identity settings.
 */
import { bindGroupLayoutOf } from '../../../../../packages/shared/src/services/gpu/pipelines/bindGroupLayoutOf';
import { renderPipeline } from '../../../../../packages/shared/src/services/gpu/pipelines/renderPipeline';
import gradeVertexWgsl from '../../../../../src/services/gpu/shaders/tools/galaxyRenderer/grade/vertex.wesl?static';
import gradeFragmentWgsl from '../../../../../src/services/gpu/shaders/tools/galaxyRenderer/grade/fragment.wesl?static';
import linearFragmentWgsl from '../../../../../src/services/gpu/shaders/tools/galaxyRenderer/grade/linearFragment.wesl?static';

/** Fragment-only: grade's `vs` reads no binding. Both fragments declare the same three. */
export const GRADE_LAYOUT = bindGroupLayoutOf(gradeFragmentWgsl, 0);

export type GradePipelineDeps = {
  readonly device: GPUDevice;
  readonly swapFormat: GPUTextureFormat;
  readonly hdrFormat: GPUTextureFormat;
};

export type GradePipeline = {
  readonly linearGradePipe: GPURenderPipeline;
  readonly gradePipe: GPURenderPipeline;
  readonly gradeSampler: GPUSampler;
};

export async function createGradePipeline(deps: GradePipelineDeps): Promise<GradePipeline> {
  const { device, swapFormat, hdrFormat } = deps;
  const pipe = (
    label: string,
    module: typeof gradeFragmentWgsl | typeof linearFragmentWgsl,
    format: GPUTextureFormat,
  ) =>
    renderPipeline(device, {
      label,
      layout: [GRADE_LAYOUT],
      vertex: { module: gradeVertexWgsl, entryPoint: 'vs' },
      fragment: { module, entryPoint: 'fs', targets: [{ format }] },
      primitive: { topology: 'triangle-list' },
    });
  const [linearGradePipe, gradePipe] = await Promise.all([
    pipe('galaxy:linearGradePipe', linearFragmentWgsl, hdrFormat),
    pipe('galaxy:gradePipe', gradeFragmentWgsl, swapFormat),
  ]);
  const gradeSampler = device.createSampler({
    label: 'galaxy:gradeSampler',
    magFilter: 'nearest',
    minFilter: 'nearest',
  });
  return { linearGradePipe, gradePipe, gradeSampler };
}
