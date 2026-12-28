import { expect, it, vi } from 'vitest';
import { writeStarBlock } from '../../../../../../src/layers/milkyWay/field/render/jobs/writeStarBlock';
import { destroyRenderer } from '../../../../../../src/services/gpu/destroyRenderer';

// The block arrives after the galaxy, so its field can be gone by then, and a write to
// a destroyed texture is a GPU validation error.
it('writes the star block, and nothing into a renderer destroyed while it was built', async () => {
  const writeTexture = vi.fn();
  const rendererOf = () =>
    ({
      device: { queue: { writeTexture } },
      resources: { starBlockTexture: { destroy() {} } },
    }) as unknown as Parameters<typeof writeStarBlock>[0];

  const gone = rendererOf();
  const late = writeStarBlock(gone);
  destroyRenderer(gone);
  await late;
  expect(writeTexture).not.toHaveBeenCalled();

  await writeStarBlock(rendererOf());
  expect(writeTexture).toHaveBeenCalled();
}, 60_000);
