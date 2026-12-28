import { describe, expect, it } from 'vitest';

import { flightShotFrame } from '../../../tools/site/utils/flightShotFrame';

describe('flightShotFrame', () => {
  const still = { width: 1080, height: 2400 };
  // Where the target lands in the crop, and the lens's focal length in pixels.
  const read = (frame: ReturnType<typeof flightShotFrame>) => ({
    targetX: (frame.canvas.width / 2 - frame.crop.left) / frame.crop.width,
    targetY: (frame.canvas.height / 2 - frame.crop.top) / frame.crop.height,
    focalPx: frame.canvas.height / 2 / Math.tan((frame.fovDeg * Math.PI) / 360),
  });

  it('a cut-out keeps the still’s target and pixel scale, on a canvas `scale` times its size', () => {
    const plain = flightShotFrame(still, [0.5, 0.4], 0.5);
    const grown = flightShotFrame(still, [0.5, 0.4], 0.5, 2);
    for (const frame of [plain, grown]) {
      const { targetX, targetY, focalPx } = read(frame);
      expect(targetX).toBeCloseTo(0.5);
      expect(targetY).toBeCloseTo(0.4);
      expect(focalPx).toBeCloseTo(1200);
    }
    expect(grown.crop.width).toBe(2 * plain.crop.width);
    expect(grown.crop.height).toBe(2 * plain.crop.height);
  });

  it('a centred target needs no crop', () => {
    const frame = flightShotFrame({ width: 1600, height: 900 }, [0.5, 0.5], 0.866);
    expect(frame.canvas).toEqual({ width: 1600, height: 900 });
    expect(frame.crop).toEqual({ left: 0, top: 0, width: 1600, height: 900 });
  });
});
