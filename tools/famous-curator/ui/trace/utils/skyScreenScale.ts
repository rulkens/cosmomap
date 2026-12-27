/** Screen px per unit of the left panel's frame, at its zoom now. */
export function skyScreenScale(): number {
  const svg = document.querySelector<SVGSVGElement>('[data-panel="sky"] > svg');
  return svg?.getScreenCTM?.()?.a ?? 1;
}
