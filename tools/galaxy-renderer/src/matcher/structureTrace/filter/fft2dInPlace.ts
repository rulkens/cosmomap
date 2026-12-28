import { fft } from '../../../../../utils/math/fft';

/** Forward 2-D transform of a row-major complex image with power-of-two sides. */
export function fft2dInPlace(re: Float64Array, im: Float64Array, width: number): void {
  const height = re.length / width;
  for (let y = 0; y < height; y++)
    fft(re.subarray(y * width, (y + 1) * width), im.subarray(y * width, (y + 1) * width));
  const columnRe = new Float64Array(height);
  const columnIm = new Float64Array(height);
  for (let x = 0; x < width; x++) {
    for (let y = 0; y < height; y++) {
      columnRe[y] = re[y * width + x]!;
      columnIm[y] = im[y * width + x]!;
    }
    fft(columnRe, columnIm);
    for (let y = 0; y < height; y++) {
      re[y * width + x] = columnRe[y]!;
      im[y * width + x] = columnIm[y]!;
    }
  }
}
