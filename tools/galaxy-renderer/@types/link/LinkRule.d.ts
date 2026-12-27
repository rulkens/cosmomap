/** What a value a link states must be. A pair is a number, held to that range. */
export type LinkRule =
  | readonly [min: number, max: number]
  | 'number'
  | 'boolean'
  | 'numbers'
  | 'list'
  | { readonly oneOf: readonly unknown[] };
