/**
 * A component file `<Name>.tsx` lives in its own `<Name>/` folder, beside its stylesheet and
 * helpers, and default-exports the component. Containers stay flat in their `containers/<concern>/`
 * folder; a Layer's sit flat in its `<concern>/ui/`, known by the `Container` suffix. One SCOPES row
 * per tree; `debt` is today's breaches per file and only shrinks.
 */
import { readFileSync } from 'node:fs';
import { basename, dirname, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_COMPONENT_FOLDER_DEBT } from '../helpers/conventions/appComponentFolderDebt';
import { debtMismatches } from '../helpers/conventions/debtMismatches';
import { LAYER_COMPONENT_FOLDER_DEBT } from '../helpers/conventions/layerComponentFolderDebt';
import { walkFiles } from '../helpers/conventions/walkFiles';

type Scope = {
  readonly name: string;
  readonly roots: readonly string[];
  /** The tree keeps containers beside its components, not in a `containers/` folder. */
  readonly flatBySuffix?: boolean;
  readonly debt?: Readonly<Record<string, number>>;
};

const SCOPES: readonly Scope[] = [
  { name: 'mcpm-workbench', roots: ['packages/mcpm-workbench/src/ui'] },
  { name: 'famous-curator', roots: ['tools/famous-curator/ui'] },
  { name: 'galaxy-editor', roots: ['tools/galaxy-editor'] },
  { name: 'app', roots: ['src/components'], debt: APP_COMPONENT_FOLDER_DEBT },
  {
    name: 'app layers',
    roots: ['src/layers'],
    flatBySuffix: true,
    debt: LAYER_COMPONENT_FOLDER_DEBT,
  },
  { name: 'shared', roots: ['packages/shared/src/components'] },
];

// A text check, not a parse: `export default <name or call>;` is the one shape the convention uses.
const DEFAULT_EXPORT = /^export default (?!function|class)/m;

function componentFileProblems(file: string, flatBySuffix = false): string[] {
  const own = basename(file, '.tsx');
  const flat =
    file.split(sep).includes('containers') || (flatBySuffix && own.endsWith('Container'));
  const folder = flat || basename(dirname(file)) === own ? [] : [`move it into ${own}/`];
  const exported = DEFAULT_EXPORT.test(readFileSync(file, 'utf8'));
  return [...folder, ...(exported ? [] : ['no default export'])];
}

// A component file is a PascalCase `.tsx`; `main.tsx` and the like are not.
const componentFiles = (roots: readonly string[]) =>
  roots
    .flatMap((root) => walkFiles(root, ['.tsx']))
    .filter((file) => /^[A-Z]/.test(basename(file)) && !file.endsWith('.test.tsx'));

describe.each(SCOPES)('$name: a component has its folder', ({ roots, flatBySuffix, debt = {} }) => {
  it('every component file sits in its own folder and default-exports', () => {
    const files = componentFiles(roots);
    expect(files.length).toBeGreaterThan(0);
    const found = new Map(files.map((f) => [f, componentFileProblems(f, flatBySuffix)] as const));
    expect(
      debtMismatches(found, debt),
      'Put the component in <Name>/<Name>.tsx (npm run move-files) and `export default` it.',
    ).toEqual([]);
  });
});
