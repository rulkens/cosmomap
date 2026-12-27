let latest = 0;

/** A claim on what opens next: false once a later pick or click has claimed it. */
export function claimOpen(): () => boolean {
  const claim = ++latest;
  return () => claim === latest;
}
