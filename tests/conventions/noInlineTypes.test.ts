/**
 * CLAUDE.md: "types never live inline in implementation files", a `.tsx` component's own `Props`
 * the one exception. No compiler check enforces this, so it's a sweep, same ratchet idiom as
 * typeFilesAreDeclarations.test.ts: an entry must still exist and still violate, or be removed.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { INLINE_TYPE_FILES } from '../helpers/conventions/inlineTypeFiles';

const SKIP_NAMES = new Set(['node_modules', '@types', 'types']);
const SKIP_PATHS = new Set([
  'tools/stars-rs/target',
  'tools/vendor-types',
  'packages/mcpm-workbench/tests',
]);

function sourceFilesUnder(root: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_NAMES.has(entry.name) || SKIP_PATHS.has(path)) continue;
      out.push(...sourceFilesUnder(path));
    } else if (/\.(tsx?|cts)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      if (entry.name.endsWith('.generated.ts')) continue;
      out.push(path);
    }
  }
  return out;
}

const files = [
  ...sourceFilesUnder('src'),
  ...sourceFilesUnder('packages/shared/src'),
  ...sourceFilesUnder('tools'),
  ...sourceFilesUnder('packages/mcpm-workbench'),
  ...sourceFilesUnder('packages/website/src'),
  ...sourceFilesUnder('packages/desktop/src'),
  ...sourceFilesUnder('packages/desktop/scripts'),
  ...sourceFilesUnder('packages/move-files/src'),
];
expect(files.length).toBeGreaterThan(0);

/** The first `type`/`interface` at any depth other than a `.tsx` file's `*Props` (componentPropsName.test.ts names those). */
function inlineTypeLine(file: string): number | undefined {
  const text = readFileSync(file, 'utf8');
  if (!/\b(type|interface)\b/.test(text)) return undefined;
  const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  const isTsx = file.endsWith('.tsx');
  // The raw compiler tree, stopping at the first hit: ts-morph wrapping every node timed this out.
  const visit = (node: ts.Node): ts.Node | undefined => {
    if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
      if (!(isTsx && node.name.text.endsWith('Props'))) return node;
    }
    return ts.forEachChild(node, visit);
  };
  const found = visit(sourceFile);
  return found && sourceFile.getLineAndCharacterOfPosition(found.getStart(sourceFile)).line + 1;
}

describe('no inline type/interface declarations outside a types home', () => {
  it('no file outside INLINE_TYPE_FILES declares one', { timeout: 30_000 }, () => {
    const offenders = files
      .filter((f) => !INLINE_TYPE_FILES.has(f))
      .flatMap((file) => {
        const line = inlineTypeLine(file);
        return line === undefined ? [] : [`${file}:${line} declares an inline type`];
      });
    expect(offenders).toEqual([]);
  });

  it(
    'every INLINE_TYPE_FILES entry still exists and still declares one',
    { timeout: 30_000 },
    () => {
      const stale = [...INLINE_TYPE_FILES].filter(
        (file) => !files.includes(file) || inlineTypeLine(file) === undefined,
      );
      expect(stale).toEqual([]);
    },
  );
});
