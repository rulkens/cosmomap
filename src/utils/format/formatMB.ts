/** Bytes as binary megabytes with one decimal, without the unit. */
export function formatMB(bytes: number): string {
  return (bytes / 1_048_576).toFixed(1);
}
