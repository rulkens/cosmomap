/**
 * The maps files beside `GALAXY_PRESETS`' documents, by path, for a document opened from disk. Dev
 * only and lazy, as those are.
 */
export const GALAXY_MAPS_FILES: Readonly<Record<string, () => Promise<string>>> = import.meta.env
  .DEV
  ? import.meta.glob<string>('../../../../data/raw/galaxy-dust/documents/*.maps.bin', {
      query: '?url',
      import: 'default',
    })
  : {};
