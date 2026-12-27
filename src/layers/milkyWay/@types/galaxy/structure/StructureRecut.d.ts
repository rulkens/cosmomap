/** A cut or join of curves, for what is paired with them by id: the ids are chosen once. */
export type StructureRecut =
  | {
      readonly type: 'split';
      readonly id: string;
      readonly node: number;
      readonly outer: string;
    }
  | { readonly type: 'join'; readonly keep: string; readonly other: string };
