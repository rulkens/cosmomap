/** Several ways back as one; undefined when none of them has anything to do. */
export function allRestores(
  ...restores: readonly ((() => void) | undefined)[]
): (() => void) | undefined {
  const live = restores.filter((restore) => restore !== undefined);
  return live.length > 0 ? () => live.forEach((restore) => restore()) : undefined;
}
