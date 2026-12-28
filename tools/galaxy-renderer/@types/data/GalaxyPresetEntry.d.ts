/** One galaxy document of this checkout, as the picker lists it. */
export type GalaxyPresetEntry = {
  /** File name in the documents folder, so a `?preset=` link can be matched back to it. */
  readonly id: string;
  readonly label: string;
  /** Other file names of this galaxy, unlisted; a link naming one opens `id`. */
  readonly aliases: readonly string[];
  /** Resolves to the file's served URL; nothing is fetched until the caller does. */
  readonly url: () => Promise<string>;
};
