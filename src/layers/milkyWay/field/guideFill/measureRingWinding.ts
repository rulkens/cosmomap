// Ring separations compared: near enough that an arm is the same arm, far enough to have turned.
const LAGS = [3, 6];
// Windings tried, radians per unit ln(radius): pitch angles down to 7 degrees either way.
const LIMIT = 8;
const STEP = 0.1;

/**
 * The turn of a log-polar map's azimuthal pattern per unit ln(radius), signed so that
 * pattern angle = angle0 + winding * ln(r / r0): the shift that best
 * correlates each ring with the rings `LAGS` further out, over their measured cells. Rows are
 * rings, inner first, over `rMin`..1. `score` is that correlation, 0 where nothing lines up.
 */
export function measureRingWinding(
  values: ArrayLike<number>,
  known: ArrayLike<number>,
  az: number,
  rings: number,
  rMin: number,
  fromRing = 0,
  toRing = rings,
): { readonly winding: number; readonly score: number } {
  const residual = new Float32Array(az * rings);
  for (let ring = fromRing; ring < toRing; ring++) {
    let sum = 0;
    let count = 0;
    for (let i = 0; i < az; i++) {
      if (!known[ring * az + i]) continue;
      sum += values[ring * az + i]!;
      count++;
    }
    for (let i = 0; i < az; i++) {
      residual[ring * az + i] = known[ring * az + i] ? values[ring * az + i]! - sum / count : 0;
    }
  }
  const perRing = -Math.log(rMin) / rings;
  let best = { winding: 0, score: 0 };
  for (let step = -LIMIT / STEP; step <= LIMIT / STEP; step++) {
    const winding = step * STEP;
    let cross = 0;
    let near = 0;
    let far = 0;
    for (const lag of LAGS) {
      const shift = (winding * lag * perRing * az) / (2 * Math.PI);
      const whole = Math.floor(shift);
      const part = shift - whole;
      for (let ring = fromRing; ring + lag < toRing; ring++) {
        for (let i = 0; i < az; i++) {
          const left = ((((i + whole) % az) + az) % az) + (ring + lag) * az;
          const right = ((((i + whole + 1) % az) + az) % az) + (ring + lag) * az;
          if (!known[ring * az + i] || !known[left] || !known[right]) continue;
          const a = residual[ring * az + i]!;
          const b = residual[left]! * (1 - part) + residual[right]! * part;
          cross += a * b;
          near += a * a;
          far += b * b;
        }
      }
    }
    const score = near > 0 && far > 0 ? cross / Math.sqrt(near * far) : 0;
    if (score > best.score) best = { winding, score };
  }
  return best;
}
