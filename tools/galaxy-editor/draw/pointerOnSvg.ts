/** The pointer of `e` in the drawing units of the `<svg>` the pressed element is in. */
export function pointerOnSvg(e: {
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: SVGElement;
}): readonly [number, number] {
  const matrix = e.currentTarget.ownerSVGElement!.getScreenCTM()!.inverse();
  const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix);
  return [x, y];
}
