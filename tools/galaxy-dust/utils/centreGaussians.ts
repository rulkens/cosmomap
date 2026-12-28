import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { CentreGaussian } from '../@types/CentreGaussian';

/** A bar's light as the renderer places it, seen face-on. */
export function barGaussians(bar: Galaxy['bar']): CentreGaussian[] {
  return bar.blobs.map((blob) => ({
    light: bar.light * blob.share,
    gr: bar.gr,
    at: blob.offset * bar.length,
    along: blob.along * bar.length,
    across: blob.across * bar.width,
    angle: bar.angle,
  }));
}

export function bulgeGaussians(bulge: Galaxy['bulge']): CentreGaussian[] {
  return bulge.shells.map((shell) => ({
    light: bulge.light * shell.share,
    gr: bulge.gr + shell.gr,
    at: 0,
    along: shell.sigma * bulge.radius,
    across: shell.sigma * bulge.radius,
    angle: 0,
  }));
}
