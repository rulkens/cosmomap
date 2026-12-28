import { describe, it, expect } from 'vitest';
import { listProjectFiles } from '../src/listProjectFiles';
import { loadMoveContext } from '../src/loadMoveContext';
import { planMoves } from '../src/planMoves';
import { readSnapshot } from '../src/readSnapshot';
import { makeRepo } from './helpers/makeRepo';

const files = {
  'package.json': JSON.stringify({ name: 'root', workspaces: ['packages/*'] }),
  'tsconfig.json': JSON.stringify({ compilerOptions: {} }),
  'packages/shared/package.json': JSON.stringify({ name: '@x/shared' }),
  'packages/shared/src/a.ts': 'export type A = 1;\n',
  'packages/shared/src/a.module.css': '.root {}\n',
  'packages/app/package.json': JSON.stringify({ name: '@x/app' }),
  'packages/app/tsconfig.json': JSON.stringify({ compilerOptions: {} }),
  'packages/app/src/use.ts':
    "import type { A } from '@x/shared/src/a';\nexport type B = import('@x/shared/src/a').A;\n",
  'packages/app/src/use.module.css':
    ".root {\n  composes: root from '@x/shared/src/a.module.css';\n}\n",
};

// The new text of both importers after moving the shared module and its stylesheet into `dir`.
function movedInto(dir: string): { ts?: string; css?: string } {
  const root = makeRepo(files);
  const paths = listProjectFiles(root);
  const result = planMoves(
    ['a.ts', 'a.module.css'].map((name) => ({
      from: `packages/shared/src/${name}`,
      to: `${dir}/${name}`,
    })),
    readSnapshot(paths),
    loadMoveContext(root, paths),
  );
  if (!result.ok) throw new Error(JSON.stringify(result.refusals));
  expect(result.plan.findings).toEqual([]);
  const text = (rel: string) => result.plan.edits.find((e) => e.from === `${root}/${rel}`)?.text;
  return { ts: text('packages/app/src/use.ts'), css: text('packages/app/src/use.module.css') };
}

describe('imports of a workspace package by name', () => {
  it('stay by name when the file stays in the package', () => {
    const { ts, css } = movedInto('packages/shared/src/sub');
    expect(ts).toBe(
      "import type { A } from '@x/shared/src/sub/a';\nexport type B = import('@x/shared/src/sub/a').A;\n",
    );
    expect(css).toContain("from '@x/shared/src/sub/a.module.css';");
  });

  it('become relative when the file leaves the package', () => {
    const { ts, css } = movedInto('lib');
    expect(ts).toBe(
      "import type { A } from '../../../lib/a';\nexport type B = import('../../../lib/a').A;\n",
    );
    expect(css).toContain("from '../../../lib/a.module.css';");
  });
});
