import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

import type { DraftBakeRequest } from '../@types/plugin/DraftBakeRequest';

/** `bake-nebula <id> --draft` as its own process, from the repo root. Rejects with the line that
 *  says why. */
export function runDraftBake({ id, onLine, signal }: DraftBakeRequest): Promise<void> {
  const child = spawn(
    process.execPath,
    ['--import', 'tsx', 'tools/nebulae/bakeNebula.ts', id, '--draft'],
    { signal, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  const errors: string[] = [];
  createInterface({ input: child.stdout }).on('line', onLine);
  createInterface({ input: child.stderr }).on('line', (line) => {
    errors.push(line);
    onLine(line);
  });
  return new Promise((done, fail) => {
    // An abort is reported here and then by `close`, which is the one that means "gone".
    child.on('error', (error) => errors.push(error.message));
    child.on('close', (code) => {
      if (code === 0) return done();
      // Node ends a stack trace with its version, so the last line alone says nothing.
      const why = [...errors].reverse().find((line) => /Error|^bake/.test(line)) ?? errors.at(-1);
      fail(new Error(why ?? `the bake ended with ${code}`));
    });
  });
}
