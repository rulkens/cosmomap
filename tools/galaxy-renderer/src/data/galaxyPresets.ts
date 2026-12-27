import type { GalaxyPresetEntry } from '../../@types/data/GalaxyPresetEntry';
import { listGalaxyPresets } from '../presets/listGalaxyPresets';

/**
 * The gitignored galaxy documents in `data/raw/galaxy-dust/documents`, listed by the dev server
 * only: the DEV guard is what keeps `data/raw` out of the deployed build. Lazy `?url`, so listing
 * fetches no file.
 */
export const GALAXY_PRESETS: readonly GalaxyPresetEntry[] = import.meta.env.DEV
  ? listGalaxyPresets(
      import.meta.glob<string>('../../../../data/raw/galaxy-dust/documents/*.json', {
        query: '?url',
        import: 'default',
      }),
    )
  : [];
