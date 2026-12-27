import type { NebulaRecipe } from '../../src/@types/data/nebula/NebulaRecipe';

function fail(field: string, wanted: string): never {
  throw new Error(`${field}: expected ${wanted}`);
}

function object(value: unknown, field: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    fail(field, 'an object');
  }
  return value as Record<string, unknown>;
}

function list(value: unknown, field: string, min = 0): unknown[] {
  if (!Array.isArray(value) || value.length < min) fail(field, `a list of at least ${min}`);
  return value;
}

function num(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(field, 'a number');
  return value;
}

function positive(value: unknown, field: string): void {
  if (num(value, field) <= 0) fail(field, 'a number above 0');
}

function text(value: unknown, field: string): string {
  if (typeof value !== 'string') fail(field, 'a string');
  return value;
}

function numbers(value: unknown, field: string, count: number): number[] {
  const items = list(value, field);
  if (items.length !== count) fail(field, `${count} numbers`);
  return items.map((item, i) => num(item, `${field}[${i}]`));
}

function polygon(value: unknown, field: string): void {
  list(value, field, 3).forEach((corner, i) => numbers(corner, `${field}[${i}]`, 2));
}

function image(value: unknown): void {
  const it = object(value, 'image');
  // Joined onto the image folder's path, so a bare name only.
  if (!/^\w[\w.-]*$/.test(text(it.file, 'image.file'))) fail('image.file', 'a file name');
  text(it.url, 'image.url');
  text(it.credit, 'image.credit');
  numbers(it.sizePx, 'image.sizePx', 2).forEach((n, i) => positive(n, `image.sizePx[${i}]`));
  positive(it.widthArcmin, 'image.widthArcmin');
  num(it.rollDeg, 'image.rollDeg');
}

function layer(value: unknown, field: string): void {
  const it = object(value, field);
  text(it.name, `${field}.name`);
  if (it.basis !== 'measured' && it.basis !== 'modelled') {
    fail(`${field}.basis`, "'measured' or 'modelled'");
  }
  text(it.source, `${field}.source`);
  list(it.points, `${field}.points`, 1).forEach((p, i) => numbers(p, `${field}.points[${i}]`, 3));
  if (it.outline !== undefined) polygon(it.outline, `${field}.outline`);
  if (it.over !== undefined) text(it.over, `${field}.over`);
}

/** A `recipe.json` body, or a throw that names the bad field. */
export function parseNebulaRecipe(value: unknown): NebulaRecipe {
  const recipe = object(value, 'recipe');
  image(recipe.image);
  list(recipe.stars, 'stars').forEach((value, i) => {
    const star = object(value, `stars[${i}]`);
    for (const key of ['x', 'y', 'r']) num(star[key], `stars[${i}].${key}`);
    if (star.spike !== undefined) num(star.spike, `stars[${i}].spike`);
  });
  list(recipe.haze, 'haze').forEach((area, i) => polygon(area, `haze[${i}]`));
  list(recipe.layers, 'layers', 1).forEach((value, i) => layer(value, `layers[${i}]`));
  const [far, near] = numbers(recipe.zRangePc, 'zRangePc', 2);
  if (far! >= near!) fail('zRangePc', '[far, near] with far below near');
  numbers(object(recipe.light, 'light').positionPc, 'light.positionPc', 3);
  const dust = object(recipe.dust, 'dust');
  positive(dust.peakPerPc, 'dust.peakPerPc');
  positive(dust.maxHalfThicknessPc, 'dust.maxHalfThicknessPc');
  if (!Number.isInteger(dust.seed)) fail('dust.seed', 'a whole number');
  return value as NebulaRecipe;
}
