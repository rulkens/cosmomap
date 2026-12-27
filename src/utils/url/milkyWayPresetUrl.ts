/** The galaxy document named by `?milkyWayPreset=<url>` (dev only), or null; null off a page. */
export function milkyWayPresetUrl(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('milkyWayPreset') || null;
}
