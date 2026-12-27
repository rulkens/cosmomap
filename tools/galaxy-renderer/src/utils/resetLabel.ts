/** "Reset arm cloud", from a heading in any case; the initialisms stay capital. */
export function resetLabel(name: string): string {
  return `Reset ${name.toLowerCase().replace(/\b(hii|ism|dig)\b/g, (word) => word.toUpperCase())}`;
}
