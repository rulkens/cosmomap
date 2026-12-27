import type { Vec3 } from '../../../../../../../packages/shared/src/@types/math/Vec3';
import type { MapCentreInputs } from '../../@types/MapCentreInputs';
import type { GalaxyCentralGaussian } from '../../../lightGuide/@types/GalaxyCentralGaussian';
import { CENTRAL_GAUSSIAN_COUNT } from '../../../lightGuide/data/centralGaussianCount.constants';
import { starColourOf } from '../../../lightGuide/utils/starColourOf';
import { BULGE_COLOR } from '../../../mixture/data/bulgeColor.constants';
import { TAU_ROOT3 } from '../../../starFormation/data/tauRoot3';
import { unitsOfKpc } from '../../../../../../utils/galaxy/unitsOfKpc';
import { MILKY_WAY_LUMINOSITY } from '../../data/milkyWayLuminosity.constants';
import { REFERENCE_SPHEROID } from '../../data/referenceSpheroid.constants';
import { referenceBulgeSigma } from './referenceBulgeSigma';
import { unitTintOf } from './unitTintOf';

/** The bulge and the bar as the emitting Gaussians the light layer evaluates per pixel. */
export function mapCentreOf({ bulge, bar, radiusKpc }: MapCentreInputs): GalaxyCentralGaussian[] {
  const outerRadius = unitsOfKpc(radiusKpc);
  // A bar's lobe grows no taller than this: a long flat body, not a ball.
  const tallest = referenceBulgeSigma(outerRadius);
  const body = (
    offset: number,
    angle: number,
    [along, polar, across]: Readonly<Vec3>,
    light: number,
    gr: number,
    warm = 0,
  ): GalaxyCentralGaussian => {
    const measured = unitTintOf(starColourOf(gr));
    const warmer = unitTintOf(BULGE_COLOR);
    const peak = (MILKY_WAY_LUMINOSITY * light) / (TAU_ROOT3 * along * polar * across);
    const cosAngle = Math.cos(angle);
    const sinAngle = Math.sin(angle);
    const [r, g, b] = measured.map(
      (channel, c) => (1 - warm) * channel + warm * warmer[c]!,
    ) as Vec3;
    return {
      center: [offset * cosAngle, 0, offset * sinAngle],
      cosAngle,
      inverseSigma: [1 / along, 1 / polar, 1 / across],
      sinAngle,
      emission: [peak * r, peak * g, peak * b],
    };
  };
  const spheroid = bulge.shells.map((shell, i) => {
    const radius = shell.sigma * bulge.radius * outerRadius;
    // Shells run inside out: the measured colour at the heart, the v2 bulge's warmer one outside.
    const warm = (0.5 * i) / Math.max(1, bulge.shells.length - 1);
    return body(
      0,
      0,
      [radius, bulge.flattening * radius, radius],
      bulge.light * shell.share,
      bulge.gr + shell.gr,
      warm,
    );
  });
  const length = bar.length * outerRadius;
  const flattened = tallest * REFERENCE_SPHEROID.flattening;
  const lobes = bar.blobs.map((blob) => {
    const polar = blob.polar * bar.height * outerRadius;
    return body(
      blob.offset * length,
      bar.angle,
      [
        blob.along * length,
        polar / Math.hypot(1, polar / flattened),
        blob.across * bar.width * outerRadius,
      ],
      bar.light * blob.share,
      bar.gr,
    );
  });
  return [...spheroid, ...lobes].slice(0, CENTRAL_GAUSSIAN_COUNT);
}
