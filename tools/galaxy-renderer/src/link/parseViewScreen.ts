import type { ViewScreen } from '../../@types/link/ViewScreen';

/** `WxH` or `WxH@dpr` (dpr 2 when unsaid), else null. */
export function parseViewScreen(text: string | null): ViewScreen | null {
  const match = /^(\d+)x(\d+)(?:@(\d+(?:\.\d+)?))?$/.exec(text ?? '');
  if (!match) return null;
  return { width: Number(match[1]), height: Number(match[2]), dpr: Number(match[3] ?? 2) };
}
