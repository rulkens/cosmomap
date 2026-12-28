import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** The galaxies of `dustDir` that have measurement files. */
export function measuredGalaxyIds(dustDir: string): string[] {
  return readdirSync(dustDir)
    .filter((id) => existsSync(join(dustDir, id, 'measured')))
    .sort();
}
