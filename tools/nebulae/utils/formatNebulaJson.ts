import { format, resolveConfig } from 'prettier';

/** The text of a committed `recipe.json` or `look.json`: the repo's prettier over compact JSON,
 *  which keeps short objects and lists on one line, so a save's diff shows only what changed. */
export async function formatNebulaJson(value: unknown): Promise<string> {
  // The config that governs `data/nebulae/`, wherever the file being written lives.
  const config = await resolveConfig('data/nebulae/recipe.json');
  return format(JSON.stringify(value), { ...config, parser: 'json' });
}
