/** Mean, 99th percentile and worst frame of per-pixel changes between consecutive frames. */
export function changeStats(changes: readonly Float32Array[]): {
  mean: number;
  p99: number;
  worstFrame: number;
  worstMean: number;
} {
  const histogram = new Array<number>(2560).fill(0);
  const means = changes.map((change) => {
    let sum = 0;
    for (const value of change) {
      sum += value;
      histogram[Math.min(histogram.length - 1, Math.round(value * 10))]!++;
    }
    return sum / change.length;
  });
  const total = changes.length * (changes[0]?.length ?? 0);
  let seen = 0;
  const worstMean = Math.max(...means);
  return {
    mean: means.reduce((a, b) => a + b, 0) / means.length,
    p99: histogram.findIndex((count) => (seen += count) >= 0.99 * total) / 10,
    worstFrame: means.indexOf(worstMean) + 1,
    worstMean,
  };
}
