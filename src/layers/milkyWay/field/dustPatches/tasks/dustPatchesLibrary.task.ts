import type { DustPatchesLibrary } from '../@types/DustPatchesLibrary';
import type { DustPatchesManifest } from '../@types/DustPatchesManifest';
import { decodeDustPatchesLibrary } from '../utils/decodeDustPatchesLibrary';

/** Task: unpack the patch sources, a few hundred ms of arithmetic, once a session. */
export function dustPatchesLibrary(
  manifest: DustPatchesManifest,
  bytes: ArrayBuffer,
): DustPatchesLibrary {
  return decodeDustPatchesLibrary(manifest, bytes);
}
