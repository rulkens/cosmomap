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

  it('an off-centre target lands where asked, and the lens keeps its pixel scale', () => {
    const frame = flightShotFrame(still, [0.5, 0.4], 0.5);
    const { targetX, targetY, focalPx } = read(frame);
    expect(targetX).toBeCloseTo(0.5);
    expect(targetY).toBeCloseTo(0.4);
    expect(focalPx).toBeCloseTo(1200);
    expect(frame.crop).toMatchObject(still);
  });

  it('a centred target needs no crop', () => {
    const frame = flightShotFrame({ width: 1600, height: 900 }, [0.5, 0.5], 0.866);
    expect(frame.canvas).toEqual({ width: 1600, height: 900 });
    expect(frame.crop).toEqual({ left: 0, top: 0, width: 1600, height: 900 });
  });
});
