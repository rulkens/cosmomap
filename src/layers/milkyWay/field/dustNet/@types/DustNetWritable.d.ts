import type { DustNetColumn } from './DustNetColumn';

/** What the write pass reads of a finished build, whichever model asked for it. */
export type DustNetWritable = Omit<DustNetColumn, 'request'> & {
  readonly request: { readonly seed: number };
};
