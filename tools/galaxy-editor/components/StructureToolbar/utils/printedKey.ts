const NAMES: Readonly<Record<string, string>> = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  backspace: 'del',
  delete: 'del',
  enter: '↵',
  escape: 'esc',
};

/** `mod+shift+z` as `⇧⌘z`. */
export function printedKey(key: string): string {
  const parts = key.split('+');
  // The plus key itself splits into two empty parts.
  const name = parts.at(-1) || '+';
  const shift = parts.includes('shift');
  const command = parts.includes('mod');
  const shown = NAMES[name] ?? (shift && !command ? name.toUpperCase() : name);
  return `${shift ? '⇧' : ''}${command ? '⌘' : ''}${shown}`;
}
