import { storageBuffer } from '../../../resources/storageBuffer';
import type { OrbitTrailPickRenderer } from '../@types/OrbitTrailPickRenderer';
import { createRenderer } from '../../../createRenderer';
import { rendererDef } from '../../../rendererDef';
import { uniformBuffer } from '../../../resources/uniformBuffer';
import { ORBIT_TRAIL_PICK_COLUMNS } from '../data/orbitTrailPickColumns.constants';
import { ORBIT_TRAIL_INITIAL_TRAILS } from '../data/orbitTrailInitialTrails.constants';
import { scratchColumns } from '../../../resources/scratchColumns';
import { ORBIT_TRAIL_PICK_VERTEX_LAYOUT } from './layouts/orbitTrailPickVertexLayout';
import { TRAIL_OCCLUSION_UNIFORMS } from './uniforms/trailOcclusionUniforms';
import { orbitTrailPickPipeline } from './pipelines/orbitTrailPickPipeline';

/**
 * orbitTrailPickRenderer: the orbit trails' pick, the visual ribbon as wide as the hit area,
 * stamping each trail's body id. Its own buffers: a pick never rewrites what the frame drew with.
 */
export function createOrbitTrailPickRenderer(
  device: GPUDevice,
  reversedZ: boolean,
): OrbitTrailPickRenderer {
  return createRenderer(
    device,
    rendererDef({
      label: 'orbitTrailPick',
      pipelines: { ribbon: orbitTrailPickPipeline({ reversedZ }) },
      resources: {
        occluders: uniformBuffer(TRAIL_OCCLUSION_UNIFORMS.size),
        instances: storageBuffer({
          resizable: true,
          initialBytes: ORBIT_TRAIL_INITIAL_TRAILS * ORBIT_TRAIL_PICK_VERTEX_LAYOUT[0].arrayStride,
          vertex: true,
        }),
        columns: scratchColumns(ORBIT_TRAIL_PICK_COLUMNS),
      },
    }),
  );
}
