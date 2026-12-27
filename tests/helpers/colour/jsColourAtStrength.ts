/**
 * JS twin of `milkyWay/field/colourStrength.wesl`, kept by hand in sync; its two constants are
 * read from the shader, so only the law itself can drift.
 */
import { readFileSync } from 'node:fs';

const SOURCE = readFileSync('src/services/gpu/shaders/milkyWay/field/colourStrength.wesl', 'utf8');

function constant(name: string): number[] {
  const found = new RegExp(`const ${name}[^=]*= vec3<f32>\\(([^)]*)\\)`).exec(SOURCE);
  if (!found) throw new Error(`colourStrength.wesl has no ${name}`);
  return found[1]!.split(',').map(Number);
}

export const REFERENCE_WHITE = constant('REFERENCE_WHITE');
const LUMA = constant('LUMA');

export const lumaOf = (colour: readonly number[]): number =>
  colour.reduce((sum, v, i) => sum + v * LUMA[i]!, 0);

export function colourAtStrength(colour: readonly number[], strength: number): readonly number[] {
  const luma = lumaOf(colour);
  if (strength === 1 || luma <= 1e-20) return colour;
  const pushed = colour.map((v, i) => {
    const white = REFERENCE_WHITE[i]!;
    return white * Math.max(v / (luma * white), 1e-3) ** strength;
  });
  const gain = luma / lumaOf(pushed);
  return pushed.map((v) => v * gain);
}
