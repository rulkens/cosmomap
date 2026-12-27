/** `lib/highlightShoulder.wesl`'s constants, held equal by `highlightShoulder.test.ts`. */
export const FIELD_SHOULDER_KNEE = 0.9;
export const FIELD_SHOULDER_EASE = 0.4;
export const FIELD_WHITE_AT = 8;
export const FIELD_WHITEST = 0.85;

/** JS twin of `lib/highlightShoulder.wesl`'s `shouldered`: change one, change the other. */
export function jsShoulder(rgb: readonly number[], shoulder: number): number[] {
  const luma = 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
  if (luma <= shoulder) return [...rgb];
  const over = Math.log(luma / shoulder);
  const past = Math.max(over - FIELD_SHOULDER_KNEE, 0);
  const held =
    shoulder * (1 + Math.min(over, FIELD_SHOULDER_KNEE) + past / (1 + FIELD_SHOULDER_EASE * past));
  const t = Math.min(1, over / Math.log(FIELD_WHITE_AT));
  const white = FIELD_WHITEST * t * t * (3 - 2 * t);
  return rgb.map((c) => c * (held / luma) * (1 - white) + held * white);
}
