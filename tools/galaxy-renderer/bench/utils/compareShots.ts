import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { maxPixelStep } from './maxPixelStep';

/** One 8-bit step is rounding; more is a different picture. */
const BAR = 1;
const LISTED = 8;

const read = (path: string) =>
  sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

/** Holds the same-named PNGs of two folders against each other; `ok` when all are within the bar. */
export async function compareShots(
  dirA: string,
  dirB: string,
): Promise<{
  ok: boolean;
  pairs: number;
  worst: { name: string; maxStep: number; changedPixels: number }[];
}> {
  const pngs = (dir: string): string[] => readdirSync(dir).filter((file) => file.endsWith('.png'));
  const names = [...new Set([...pngs(dirA), ...pngs(dirB)])].sort();
  if (names.length === 0) throw new Error(`no PNGs in ${dirA} or ${dirB}`);
  const results = [];
  for (const name of names) {
    const [a, b] = await Promise.all([read(resolve(dirA, name)), read(resolve(dirB, name))]);
    if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
      throw new Error(`${name}: the two differ in size`);
    }
    results.push({ name, ...maxPixelStep(a.data, b.data) });
  }
  const worst = results
    .filter((r) => r.changedPixels > 0)
    .sort((x, y) => y.maxStep - x.maxStep || y.changedPixels - x.changedPixels)
    .slice(0, LISTED);
  return { ok: results.every((r) => r.maxStep <= BAR), pairs: results.length, worst };
}
