import type { Invention } from './Invention';

/** What a view link can name as its galaxy: a preset file (url + text), or the built-in default. */
export type LinkSource = {
  /** Set for an invented galaxy, which has no file to name. */
  readonly invented?: Invention;
  readonly preset: string | null;
  readonly json: string | null;
};
