/** Spearman's rank correlation of the pairs; ties keep their order, which the samples barely have. */
export function rankCorrelation(pairs: readonly (readonly [number, number])[]): number {
  const ranksOf = (values: number[]): number[] => {
    const order = values.map((_, i) => i).sort((a, b) => values[a]! - values[b]!);
    const ranks = new Array<number>(values.length);
    order.forEach((index, rank) => (ranks[index] = rank));
    return ranks;
  };
  const x = ranksOf(pairs.map(([a]) => a));
  const y = ranksOf(pairs.map(([, b]) => b));
  const n = pairs.length;
  const sum = x.reduce((total, rank, i) => total + (rank - y[i]!) ** 2, 0);
  return 1 - (6 * sum) / (n * (n * n - 1));
}
