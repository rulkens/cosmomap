/** Bilinear read of a plane whose x wraps and whose y clamps. */
export function sampleWrapped(plane: Float32Array, width: number, x: number, y: number): number {
  const height = plane.length / width;
  const cy = Math.min(Math.max(y, 0), height - 1);
  const cx = ((x % width) + width) % width;
  const x0 = Math.floor(cx) % width;
  const y0 = Math.floor(cy);
  const x1 = (x0 + 1) % width;
  const y1 = Math.min(y0 + 1, height - 1);
  const fx = cx - Math.floor(cx);
  const fy = cy - y0;
  return (
    (plane[y0 * width + x0]! * (1 - fx) + plane[y0 * width + x1]! * fx) * (1 - fy) +
    (plane[y1 * width + x0]! * (1 - fx) + plane[y1 * width + x1]! * fx) * fy
  );
}
