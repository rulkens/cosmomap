/** Far points cool, near points warm, across the recipe's depth range. */
export function recipeDepthColour(zPc: number, [far, near]: readonly [number, number]): string {
  const t = Math.max(0, Math.min(1, (zPc - far) / (near - far)));
  return `hsl(${Math.round(220 - 200 * t)} 90% 62%)`;
}
