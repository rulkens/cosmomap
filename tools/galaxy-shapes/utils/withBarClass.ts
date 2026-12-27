// A strong bar, past any ring or lens written before it.
const STRONG_BAR = /^(\([^)]*\))?SB/;

/**
 * `type` with the bar the galaxy's published classification states: our catalogues' coarse spiral
 * types drop it. A weak bar (SAB) stays unbarred, as `hubbleTypeOf` reads it.
 */
export function withBarClass(type: string, classification: string | undefined): string {
  return /^S[abcdm]+$/.test(type) && STRONG_BAR.test(classification ?? '')
    ? `SB${type.slice(1)}`
    : type;
}
