import type { GalaxyBar } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyBar';
import { barShapeOfGuide } from '../../../src/layers/milkyWay/document/utils/invent/barShapeOfGuide';
import { degToRad } from '../../../src/utils/math/degToRad';
import type { GalaxyLightParts } from '../@types/GalaxyLightParts';
import type { StatedBar } from '../@types/StatedBar';

/** A box/peanut as three broad Gaussians, thicker at its ends, and the thin bar beyond it. */
function boxShape(box: NonNullable<StatedBar['box']>, length: number, radiusKpc: number) {
  const half = box.lengthKpc / radiusKpc;
  // Sigmas: a Gaussian ends at about two of them.
  const across = (half * box.ratio) / 2;
  const blobs: [number, number, number, number, number][] = [
    [0, half / 2, across, 0.8 * across, 0.45 * box.share],
    [0.45 * half, 0.28 * half, across, across, 0.275 * box.share],
    [-0.45 * half, 0.28 * half, across, across, 0.275 * box.share],
    [0, length / 2, 0.4 * across, 0.2 * across, 1 - box.share],
  ];
  const shape = barShapeOfGuide({ share: 1, angle: 0, length, blobs, gr: 0 });
  return { width: shape.width * length, height: shape.height * length, blobs: shape.blobs };
}

/**
 * The parts with the published bar in place of whatever bar they had. Its light comes out of the
 * bulge, or out of the disc's old stars; the young light stays what it was.
 */
export function withStatedBar(
  parts: GalaxyLightParts,
  stated: StatedBar,
  /** The shape of the type's bar, for one without a box. */
  typical: GalaxyBar,
  radiusKpc: number,
): GalaxyLightParts {
  const { disc, bulge } = parts;
  const length = stated.lengthKpc / radiusKpc;
  const width = ((stated.axisRatio ?? 0) * length) / 2;
  const shape = stated.box
    ? boxShape(stated.box, length, radiusKpc)
    : { width, height: (width * typical.height) / typical.width, blobs: typical.blobs };
  const fromBulge = stated.of === 'bulge';
  const light = stated.share * (fromBulge ? bulge.light : disc.light + bulge.light);
  const gr = fromBulge ? bulge.gr + (bulge.shells.at(-1)?.gr ?? 0) : disc.gr;
  const bar = { light, length, angle: degToRad(stated.angleDeg), gr, ...shape };
  if (fromBulge) return { ...parts, bar, bulge: { ...bulge, light: bulge.light - light } };
  const kept = disc.light / (disc.light - light);
  return {
    ...parts,
    bar,
    disc: {
      ...disc,
      light: disc.light - light,
      youngShare: disc.youngShare * kept,
      lineShare: disc.lineShare * kept,
    },
  };
}
