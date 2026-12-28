/** Every module specifier a TS file names: imports, re-exports and string-literal `import()`. */
import { readFileSync } from 'node:fs';
import ts from 'typescript';

// The raw compiler tree: wrapping every node in ts-morph made the sweeps several times slower.
export function tsSpecifiers(file: string): string[] {
  const sourceFile = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  const imports: string[] = [];
  const reExports: string[] = [];
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement))
      imports.push((statement.moduleSpecifier as ts.StringLiteral).text);
    else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier !== undefined)
      reExports.push((statement.moduleSpecifier as ts.StringLiteral).text);
  }
  const dynamic: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const arg = node.arguments[0];
      if (arg !== undefined && ts.isStringLiteral(arg))
        dynamic.push(arg.getText(sourceFile).slice(1, -1));
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return [...imports, ...reExports, ...dynamic];
}
