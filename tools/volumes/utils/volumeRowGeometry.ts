import type { VolumePyramidGeometry } from '../../../src/@types/data/volume/VolumePyramidGeometry';
import type { VolumePyramidFieldRow } from '../../@types/volumes/VolumePyramidFieldRow';

/** The members of a builder row that go into its sidecar. */
export function volumeRowGeometry(row: VolumePyramidFieldRow): VolumePyramidGeometry {
  return {
    gridDims: row.gridDims,
    unit: row.unit,
    voxelSize: row.voxelSize,
    origin: row.origin,
    frame: row.frame,
    rotation: row.rotation,
    dataBox: row.dataBox,
  };
}
