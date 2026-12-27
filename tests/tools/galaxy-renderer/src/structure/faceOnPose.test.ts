/** Risk: "Face-on" shows the disc mirrored or turned against the trace view it is compared with. */
import { mat4 } from 'wgpu-matrix';
import { describe, expect, it } from 'vitest';
import { orbitEye } from '../../../../../tools/galaxy-renderer/src/engine/camera/orbitEye';
import { faceOnPose } from '../../../../../tools/galaxy-renderer/src/structure/faceOnPose';

describe('faceOnPose', () => {
  it('face-on puts +x to the right and +z down', () => {
    const { az, el, dist } = faceOnPose({ az: 2.3, el: 0.2, dist: 40 });
    const view = mat4.lookAt(orbitEye(az, el, dist, [0, 0, 0]), [0, 0, 0], [0, 1, 0]);
    const m = mat4.multiply(mat4.perspective(0.8, 1, 0.1, 200), view) as Float32Array;
    const onScreen = (x: number, z: number) => {
      const w = m[3]! * x + m[11]! * z + m[15]!;
      return [(m[0]! * x + m[8]! * z + m[12]!) / w, -(m[1]! * x + m[9]! * z + m[13]!) / w];
    };
    const [centre, east, south] = [onScreen(0, 0), onScreen(5, 0), onScreen(0, 5)];
    expect(east[0]! - centre[0]!).toBeGreaterThan(0.1);
    expect(east[1]).toBeCloseTo(centre[1]!, 3);
    expect(south[1]! - centre[1]!).toBeGreaterThan(0.1);
    expect(south[0]).toBeCloseTo(centre[0]!, 3);
  });
});
