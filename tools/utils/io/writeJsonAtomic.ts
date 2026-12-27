/**
 * Read-modify-write a JSON file: re-reads `path` fresh on every call — never
 * a cached parse — so a bake CLI and a dev-server endpoint mutating the same
 * `manifest.json` compose rather than clobber each other, then writes the
 * result with `writeTextAtomic`.
 */
import { readFile } from 'node:fs/promises';
import { writeTextAtomic } from './writeTextAtomic';

export async function writeJsonAtomic<T>(
  path: string,
  update: (current: T | null) => T,
): Promise<T> {
  let current: T | null = null;
  try {
    current = JSON.parse(await readFile(path, 'utf8')) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
  }

  const next = update(current);
  await writeTextAtomic(path, `${JSON.stringify(next, null, 2)}\n`);
  return next;
}
