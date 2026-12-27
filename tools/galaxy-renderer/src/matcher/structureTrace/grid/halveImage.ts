/** 2x2 box downsample; an odd last row or column is dropped. */
export function halveImage(image: { width: number; height: number; data: Float32Array }): {
  width: number;
  height: number;
  data: Float32Array;
} {
  const width = image.width >> 1;
  const height = image.height >> 1;
  const data = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = 2 * y * image.width + 2 * x;
      data[y * width + x] =
        (image.data[i]! +
          image.data[i + 1]! +
          image.data[i + image.width]! +
          image.data[i + image.width + 1]!) /
        4;
    }
  }
  return { width, height, data };
}
