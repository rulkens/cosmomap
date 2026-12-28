import type { VolumePyramidGeometry } from '../../../@types/data/volume/VolumePyramidGeometry';
import type { VolumePyramidSidecar } from '../../../@types/data/volume/VolumePyramidSidecar';
import { VOLUME_PYRAMID_DATA_PREFIX } from '../../../data/volume/volumePyramidDataPrefix';
import {
  dataUrl,
  HttpError,
} from '../../../../packages/shared/src/services/loading/fetchWithProgress';

/** A pyramid's sidecar, read by the base load's caller and again by its detail region (an
 *  HTTP-cache hit). */
export async function fetchVolumePyramidSidecar<
  S extends VolumePyramidGeometry = VolumePyramidSidecar,
>(binBaseName: string, signal: AbortSignal): Promise<S> {
  const url = dataUrl(`${VOLUME_PYRAMID_DATA_PREFIX}/${binBaseName}.json`);
  const res = await fetch(url, { signal });
  if (!res.ok) throw new HttpError(res.status, url);
  const sidecar = (await res.json()) as S;
  // A stale mirror or cached manifest: without this the matrix is NaN and the volume just vanishes.
  if (!sidecar.rotation) throw new Error(`${url}: the sidecar has no rotation`);
  return sidecar;
}
