import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { waitForGpuLock } from './waitForGpuLock';

/**
 * Runs a timing holding the lock file at `path` (no lock when undefined). `graceMs` passes between
 * taking it and measuring, for other GPU users to pause.
 */
export async function withGpuLock<T>(
  path: string | undefined,
  graceMs: number,
  run: () => Promise<T>,
): Promise<T> {
  if (!path) return run();
  mkdirSync(dirname(path), { recursive: true });
  for (;;) {
    await waitForGpuLock(path);
    try {
      writeFileSync(path, `bench ${process.pid}`, { flag: 'wx' });
      break;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
  }
  try {
    await new Promise((r) => setTimeout(r, graceMs));
    return await run();
  } finally {
    rmSync(path, { force: true });
  }
}
