import type { GalaxyDustGuide } from '../../../src/layers/milkyWay/field/dustGen/@types/GalaxyDustGuide';
import type { GalaxyDustGuideFile } from '../@types/GalaxyDustGuideFile';

export function decodeDustGuide(bytes: Uint8Array, file: GalaxyDustGuideFile): GalaxyDustGuide {
  const { az, rings, max } = file;
  if (bytes.length !== az * rings) {
    throw new Error(`dust guide: ${bytes.length} bytes for a ${az} x ${rings} grid`);
  }
  return {
    az,
    rings,
    column: Float32Array.from(bytes, (byte) => max * (byte / 255) ** 2),
    coverage: Float32Array.from(bytes, (byte) => (byte ? 1 : 0)),
  };
}
