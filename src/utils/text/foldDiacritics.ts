// Only a precomposed (non-ASCII) letter has a mark to strip; this runs on many names per keystroke.
const NON_ASCII = /[\u0080-\uffff]/;

/** `text` without its accents, so 'boötes' reads 'bootes'; letters with no decomposition ('ø') stay. */
export function foldDiacritics(text: string): string {
  return NON_ASCII.test(text) ? text.normalize('NFD').replace(/\p{M}/gu, '') : text;
}
