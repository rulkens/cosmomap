/** The sample's values at each probability, linearly between order statistics. */
export function quantilesOf(values: readonly number[], probabilities: readonly number[]): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  return probabilities.map((p) => {
    const at = p * (sorted.length - 1);
    const low = Math.floor(at);
    return (
      sorted[low]! + (sorted[Math.min(low + 1, sorted.length - 1)]! - sorted[low]!) * (at - low)
    );
  });
}
