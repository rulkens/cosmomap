/** `current`, which lives at `prefix` in the store, with those of `values` that fall under it. */
export function withRestored<T>(
  current: T,
  prefix: string,
  values: Readonly<Record<string, unknown>>,
): T {
  return Object.entries(values).reduce((held, [path, value]) => {
    if (path === prefix) return value as T;
    if (!path.startsWith(`${prefix}.`)) return held;
    return withValue(held, path.slice(prefix.length + 1).split('.'), value) as T;
  }, current);
}

function withValue(target: unknown, [key, ...rest]: string[], value: unknown): unknown {
  const held = target as Record<string, unknown>;
  return { ...held, [key!]: rest.length ? withValue(held[key!], rest, value) : value };
}
