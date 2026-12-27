/**
 * Where the image lies on the canvas in the sun view, CSS px: its height is the canvas's over the
 * view's margin, centred in what the right panel leaves free.
 */
export function sunImageRect(
  canvasPx: { readonly width: number; readonly height: number },
  insetRightPx: number,
  imageSizePx: readonly [number, number],
  viewTan: number,
  imageTan: number,
): DOMRectReadOnly {
  const height = (canvasPx.height * imageTan) / viewTan;
  const width = (height * imageSizePx[0]) / imageSizePx[1];
  const centreX = (canvasPx.width - insetRightPx) / 2;
  return new DOMRectReadOnly(centreX - width / 2, (canvasPx.height - height) / 2, width, height);
}
