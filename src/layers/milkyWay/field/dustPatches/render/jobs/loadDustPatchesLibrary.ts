import { fetchWithProgress } from '../../../../../../../packages/shared/src/services/loading/fetchWithProgress';
import type { JobFn } from '../../../../../../@types/rendering/JobFn';
import { setBufferData } from '../../../../../../services/gpu/resources/setBufferData';
import { runTask } from '../../../../../../services/taskPool/runTask';
import type { DustPatchesDef } from '../../@types/DustPatchesDef';
import {
  DUST_PATCHES_LIBRARY_URL,
  DUST_PATCHES_MANIFEST_URL,
} from '../../data/dustPatches.constants';

/** The measured patches onto the GPU, where they stay; nothing once they are there. */
export const loadDustPatchesLibrary: JobFn<DustPatchesDef, [], void> = async (net) => {
  const { device, resources } = net;
  if (resources.cells.uploaded !== null) return;
  const { signal } = new AbortController();
  const [manifest, bytes] = await Promise.all(
    [DUST_PATCHES_MANIFEST_URL, DUST_PATCHES_LIBRARY_URL].map((url) =>
      fetchWithProgress(url, signal, () => {}),
    ),
  );
  const json = JSON.parse(new TextDecoder().decode(manifest!));
  const library = await runTask('dustPatchesLibrary', json, bytes!);
  setBufferData(device, resources.galaxies, library.galaxies);
  setBufferData(device, resources.centres, library.centres);
  setBufferData(device, resources.cells, library.cells);
  // the manifest, so the unpacked arrays are not held
  resources.cells.uploaded = json;
};
