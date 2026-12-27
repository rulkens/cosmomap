/** A catalogue name as S4G spells it: no spaces, NGC and IC numbers four digits wide. */
export function galaxyKey(name: string): string {
  return name
    .replace(/\s/g, '')
    .toUpperCase()
    .replace(/^(NGC|IC)(\d+)/, (_, catalogue: string, n: string) => catalogue + n.padStart(4, '0'));
}
