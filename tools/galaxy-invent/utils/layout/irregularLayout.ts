import { mulberry32 } from '../../../../packages/shared/src/utils/random/mulberry32';
import { gaussian } from '../../../../packages/shared/src/utils/random/gaussian';
import type { GalaxyDiscLayout } from '../../@types/layout/GalaxyDiscLayout';
import type { GalaxyLayoutBlob } from '../../@types/layout/GalaxyLayoutBlob';
import type { GalaxyLayoutHole } from '../../@types/layout/GalaxyLayoutHole';
import type { GalaxyLayoutShape } from '../../@types/layout/GalaxyLayoutShape';

const ASSOCIATIONS = 16;

/**
 * The dust of a Magellanic or amorphous irregular: a ragged disc with off-centre lumps, often a bar
 * and one stubby arm, and big cavities. Everything differs per seed. Its starlight is a measured
 * irregular's, from the library.
 */
export function irregularLayout(seed: number): Pick<GalaxyDiscLayout, 'dust' | 'holes'> {
  const rng = mulberry32(seed ^ 0x49727200);
  const between = (low: number, high: number) => low + (high - low) * rng();
  const spot = (radius: number): [number, number] => {
    const r = radius * Math.sqrt(rng());
    const at = between(0, 2 * Math.PI);
    return [r * Math.cos(at), r * Math.sin(at)];
  };

  const axis = between(0, Math.PI);
  const squash = between(0.55, 0.85);
  const skew = spot(0.16);
  /** A point drawn from the body's skewed, elongated footprint. */
  const inBody = (spread: number): [number, number] => {
    const along = gaussian(rng) * spread;
    const across = gaussian(rng) * spread * squash;
    return [
      skew[0] + along * Math.cos(axis) - across * Math.sin(axis),
      skew[1] + along * Math.sin(axis) + across * Math.cos(axis),
    ];
  };

  // The body: one broad envelope and a few lumps.
  const shapes: GalaxyLayoutShape[] = [[skew[0], skew[1], 0.3, 0.3 * squash, axis, 0.7]];
  for (let i = Math.round(between(3, 6)); i > 0; i--) {
    const major = between(0.08, 0.18);
    const [x, z] = inBody(0.22);
    shapes.push([x, z, major, major * between(0.4, 0.8), between(0, Math.PI), between(0.3, 0.7)]);
  }
  const hasBar = rng() < 0.75;
  const barAt = spot(0.16);
  const barAngle = between(0, Math.PI);
  const barHalf = between(0.18, 0.28);
  if (hasBar) {
    shapes.push([barAt[0], barAt[1], barHalf * 0.6, barHalf * 0.24, barAngle, 1.3]);
  }
  // The one stubby arm of a Magellanic galaxy: a short open spiral off one end of the bar.
  const arm: [number, number][] = [];
  if (hasBar && rng() < 0.65) {
    const sense = rng() < 0.5 ? 1 : -1;
    const turn = between(1.8, 2.8);
    for (let i = 0; i < 14; i++) {
      const t = (i + 0.5) / 14;
      const heading = barAngle + sense * (0.7 + turn * t * 0.8);
      const x = barAt[0] + barHalf * Math.cos(barAngle) + barHalf * 1.7 * t * Math.cos(heading);
      const z = barAt[1] + barHalf * Math.sin(barAngle) + barHalf * 1.7 * t * Math.sin(heading);
      arm.push([x, z]);
      shapes.push([x, z, 0.05, 0.028, heading + sense * 0.6, 0.55 * (1 - 0.5 * t)]);
    }
  }

  const holes: GalaxyLayoutHole[] = [];
  for (let i = Math.round(between(18, 30)); i > 0; i--) {
    const [x, z] = inBody(0.24);
    holes.push({ x, z, radius: Math.min(0.09, 0.016 * (1 - rng() * 0.97) ** -0.5) });
  }
  // Dust: a broad web over the whole body, off centre like the stars. The guide lays the clumps
  // over it and the refiner the filaments.
  const dust: GalaxyLayoutBlob[] = [];
  const gas = (major: number, minor: number, at: readonly number[], angle: number, share: number) =>
    dust.push({ x: at[0]!, z: at[1]!, major, minor, angle, share });
  gas(0.27, 0.27 * squash, skew, axis, 1);
  for (const [x, z, major, minor, angle, weight] of shapes.slice(1)) {
    gas(major, minor, [x, z], angle, 0.6 * Math.min(weight, 1));
  }
  // And a knot at each site of star formation: a bar's end, cavity rims, along the arm.
  for (let i = 0; i < ASSOCIATIONS; i++) {
    const onHole = rng() < 0.5 ? holes[Math.floor(rng() * holes.length)]! : null;
    let at = inBody(0.22);
    if (i === 0 && hasBar) {
      at = [barAt[0] - barHalf * Math.cos(barAngle), barAt[1] - barHalf * Math.sin(barAngle)];
    } else if (onHole) {
      const from = between(0, 2 * Math.PI);
      const rim = onHole.radius * 1.1;
      at = [onHole.x + rim * Math.cos(from), onHole.z + rim * Math.sin(from)];
    } else if (arm.length && rng() < 0.4) {
      at = arm[Math.floor(rng() * arm.length)]!;
    }
    gas(0.05, 0.03, at, between(0, Math.PI), between(0.3, 1));
  }

  return {
    holes,
    dust: {
      fray: 1,
      lumpiness: 0.45,
      rings: 128,
      blobs: dust,
      seed: seed % 9973,
    },
  };
}
