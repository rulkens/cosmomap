import { readFileSync, rmSync } from 'node:fs';
import { isProcessAlive } from './isProcessAlive';

const WAIT_LIMIT_MS = 15 * 60_000;

/**
 * Returns once nobody holds the lock at `path`. A lock a killed bench left behind (`bench <pid>`,
 * pid gone) is removed; anyone else's lock is only waited on.
 */
export async function waitForGpuLock(path: string): Promise<void> {
  const deadline = Date.now() + WAIT_LIMIT_MS;
  for (;;) {
    let holder: string;
    try {
      holder = readFileSync(path, 'utf8');
    } catch {
      return;
    }
    const pid = /^bench (\d+)/.exec(holder)?.[1];
    if (pid && !isProcessAlive(Number(pid))) rmSync(path, { force: true });
    else if (Date.now() > deadline) throw new Error(`GPU timing lock still held: ${path}`);
    else await new Promise((r) => setTimeout(r, 500));
  }
}
