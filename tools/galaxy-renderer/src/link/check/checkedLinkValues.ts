import type { CheckedLinkValues } from '../../../@types/link/CheckedLinkValues';
import type { LinkRule } from '../../../@types/link/LinkRule';
import { isPlainObject } from '../isPlainObject';

const finite = (value: unknown): value is number => Number.isFinite(value);

/**
 * The values of a link's bag that the tool can use: named by a rule, of its type, and a number held
 * to its range. The one place a link's values are trusted from.
 */
export function checkedLinkValues(
  bag: unknown,
  rules: Readonly<Record<string, LinkRule>>,
  prefix: string,
): CheckedLinkValues {
  const values: Record<string, unknown> = {};
  const refused: string[] = [];
  const ignored: string[] = [];
  if (bag === undefined) return { values, refused, ignored };
  if (!isPlainObject(bag)) {
    return { values, refused: [prefix], ignored };
  }
  for (const [name, value] of Object.entries(bag)) {
    const path = `${prefix}.${name}`;
    // A link may name `constructor`: only the table's own rows are rules.
    const rule = Object.hasOwn(rules, name) ? rules[name]! : undefined;
    if (rule === undefined) ignored.push(path);
    else if (typeof rule === 'object' && 'oneOf' in rule) {
      if (rule.oneOf.includes(value)) values[name] = value;
      else refused.push(path);
    } else if (rule === 'boolean') {
      if (typeof value === 'boolean') values[name] = value;
      else refused.push(path);
    } else if (rule === 'list' || rule === 'numbers') {
      if (Array.isArray(value) && (rule === 'list' || value.every(finite))) values[name] = value;
      else refused.push(path);
    } else if (!finite(value)) refused.push(path);
    else if (rule === 'number') values[name] = value;
    else {
      const held = Math.min(rule[1], Math.max(rule[0], value));
      if (held !== value) ignored.push(`${path} (held to ${held})`);
      values[name] = held;
    }
  }
  return { values, refused, ignored };
}
