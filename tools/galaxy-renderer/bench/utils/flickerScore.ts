import { changeStats } from './changeStats';

/**
 * How much a sequence's error against its reference changes from frame to frame, in 8-bit
 * luminance levels: a smooth camera move leaves a steady error alone, so what is left flickers.
 */
export function flickerScore(
  frames: readonly Uint8Array[],
  refs: readonly Uint8Array[],
): ReturnType<typeof changeStats> & { changes: Float32Array[] } {
  const errors = frames.map((frame, f) =>
    Float32Array.from({ length: frame.length }, (_unused, i) => frame[i]! - refs[f]![i]!),
  );
  const changes = errors
    .slice(1)
    .map((error, f) => error.map((value, i) => Math.abs(value - errors[f]![i]!)));
  return { ...changeStats(changes), changes };
}
