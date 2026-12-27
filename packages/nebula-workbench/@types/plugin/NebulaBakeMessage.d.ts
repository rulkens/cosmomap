/** One line of the answer to `POST /api/nebula/<id>/bake`; `done` or `error` is the last. */
export type NebulaBakeMessage =
  | { readonly line: string }
  | { readonly done: true; readonly fitError: Readonly<Record<string, number>> }
  | { readonly error: string };
