import { randomUUID } from 'node:crypto';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

/** Replace `path` through a per-call temp file and a `rename`, so a reader never sees a partial
 *  write and two concurrent writers never share the temp file. */
export async function writeTextAtomic(path: string, text: string): Promise<void> {
  const tmpPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(tmpPath, text);
  await rename(tmpPath, path);
}
