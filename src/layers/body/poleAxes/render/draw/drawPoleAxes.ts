import type { DrawFn } from '../../../../../@types/rendering/DrawFn';
import type { PoleAxis } from '../../@types/PoleAxis';
import type { PoleAxisDef } from '../../@types/PoleAxisDef';
import type { PoleAxisFrame } from '../../@types/PoleAxisFrame';
import VERTEX from '../../../../../services/gpu/shaders/bodies/poleAxis/vertex.wesl?static';
import { SAMPLED_TRAIL_WIDTH_PX } from '../../../../../data/bodies/sampledTrailStyle';
import { writeUniformBuffer } from '../../../../../utils/gpu/writeUniformBuffer';
import { writeVertices } from '../../../../../utils/gpu/writeVertices';
import { uploadTrailOcclusion } from '../../../../../services/gpu/renderers/bodies/uploadTrailOcclusion';
import { bindGroup } from '../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { POLE_AXIS_LAYOUT } from '../layouts/poleAxisLayout';
import { POLE_AXIS_VERTEX_LAYOUT } from '../layouts/poleAxisVertexLayout';

/** Draw `axes`, which number at most one per `POLE_AXIS_ROWS` row. */
export const drawPoleAxes: DrawFn<
  PoleAxisDef,
  [axes: readonly PoleAxis[], frame: PoleAxisFrame]
> = (pass, poleAxes, axes, frame) => {
  if (axes.length === 0) return;
  const { device, pipelines, resources } = poleAxes;
  const { vp, viewportPx, pxPerRad, occluders, depth, ringMaps } = frame;

  uploadTrailOcclusion(device, resources.occluders, occluders, depth.frame, viewportPx);
  writeUniformBuffer(device, resources.uniforms, VERTEX.structs.PoleAxisUniforms.uniform, {
    cam: { viewProj: vp, viewportPx, pxPerRad },
    widthPx: SAMPLED_TRAIL_WIDTH_PX,
  });
  const { south, north, color, opacity, ringRadii } = resources;
  for (let i = 0; i < axes.length; i++) {
    const axis = axes[i]!;
    south.set(axis.southRelEyeMpc, i * 3);
    north.set(axis.northRelEyeMpc, i * 3);
    color.set(axis.color, i * 3);
    opacity[i] = axis.opacity;
    ringRadii.set(axis.ringRadii, i * 2);
  }
  writeVertices(
    device,
    resources.instances,
    POLE_AXIS_VERTEX_LAYOUT[0],
    { south, north, color, opacity, ringRadii },
    axes.length,
  );

  pass.setPipeline(pipelines.axes);
  pass.setBindGroup(
    0,
    bindGroup(device, POLE_AXIS_LAYOUT, {
      occ: resources.occluders,
      sceneDepth: depth.view,
      uniforms: resources.uniforms,
      ringSampler: ringMaps.sampler,
      // The texture, not `bodyMapView`: a view per call would defeat `bindGroup`'s identity cache.
      ringTexture: ringMaps.committed.get('ring') ?? ringMaps.placeholders.get('ring')!,
    }),
  );
  pass.setVertexBuffer(0, resources.instances);
  pass.draw(6, axes.length);
};
