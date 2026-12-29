import type { DrawFn } from '../../../../../../@types/rendering/DrawFn';
import type { OrbitTrailPickDef } from '../../@types/OrbitTrailPickDef';
import type { OrbitTrailPickDrawArgs } from '../../@types/OrbitTrailPickDrawArgs';
import {
  RIBBON_SEGMENTS,
  TRAIL_PICK_MIN_FADE,
} from '../../../../../../data/bodies/orbitTrailConstants';
import { columnsFor } from '../../../../resources/columnsFor';
import { ensureBufferBytes } from '../../../../resources/ensureBufferBytes';
import { writeOrbitTrailRecord } from '../../../../../../utils/orbit/writeOrbitTrailRecord';
import { writeVertices } from '../../../../../../utils/gpu/writeVertices';
import { bindGroup } from '../../../../../../../packages/shared/src/services/gpu/pipelines/bindGroup';
import { uploadTrailOcclusion } from '../../uploadTrailOcclusion';
import { ORBIT_TRAIL_PICK_VERTEX_LAYOUT } from '../layouts/orbitTrailPickVertexLayout';
import { ORBIT_TRAIL_PICK_LAYOUT } from '../layouts/orbitTrailPickLayout';

/** Stamp the trails that are drawn visibly enough, each with its body's pick id. */
export const drawOrbitTrailPicks: DrawFn<OrbitTrailPickDef, [args: OrbitTrailPickDrawArgs]> = (
  pass,
  picks,
  { trails, at, halfWidthPx, maxReachPx },
) => {
  const { device, pipelines, resources } = picks;
  const columns = columnsFor(device, resources.columns, trails.length);
  let count = 0;
  for (const trail of trails) {
    const wrote = writeOrbitTrailRecord({ ...at, ...trail }, columns, count);
    // `phase.y` is the drawn alpha: the group fade times the apparent-size ramp.
    if (!wrote || columns.phase[count * 4 + 1]! < TRAIL_PICK_MIN_FADE) continue;
    columns.pickId[count] = trail.pickId;
    columns.pickPx[count * 2] = halfWidthPx;
    columns.pickPx[count * 2 + 1] = maxReachPx;
    count++;
  }
  if (count === 0) return;

  const layout = ORBIT_TRAIL_PICK_VERTEX_LAYOUT[0];
  const buffer = ensureBufferBytes(device, resources.instances, count * layout.arrayStride);
  writeVertices(device, buffer, layout, columns, count);
  uploadTrailOcclusion(device, resources.occluders, at.occluders, at.depth.frame, at.viewportPx);

  pass.setBindGroup(
    0,
    bindGroup(device, ORBIT_TRAIL_PICK_LAYOUT, {
      occ: resources.occluders,
      sceneDepth: at.depth.view,
    }),
  );
  pass.setVertexBuffer(0, buffer);
  pass.setPipeline(pipelines.ribbon);
  pass.draw(RIBBON_SEGMENTS * 6, count, 0, 0);
};
