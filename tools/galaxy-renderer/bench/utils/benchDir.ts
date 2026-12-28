import { resolve } from 'node:path';
import { PROJECT_ROOT } from '../../../utils/io/projectRoot';

/** Instance files, logs and default outputs; under the gitignored shots folder. */
export function benchDir(): string {
  return resolve(PROJECT_ROOT, 'data/shots/bench');
}
