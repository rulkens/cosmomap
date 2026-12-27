/** One linear rgb as an rgb9e5ufloat texel: three 9-bit mantissas over a shared 5-bit exponent. */
export function packRgb9e5(r: number, g: number, b: number): number {
  const max = Math.min(65408, Math.max(r, g, b, 0));
  let exponent = Math.max(-16, Math.floor(Math.log2(max || 1e-30))) + 16;
  if (Math.round(max * 2 ** (24 - exponent)) > 511) exponent++;
  const scale = 2 ** (24 - exponent);
  const mantissa = (value: number) => Math.min(511, Math.max(0, Math.round(value * scale)));
  return (mantissa(r) | (mantissa(g) << 9) | (mantissa(b) << 18) | (exponent << 27)) >>> 0;
}
