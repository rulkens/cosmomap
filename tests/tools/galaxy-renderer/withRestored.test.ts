import { describe, expect, it } from 'vitest';
import { withRestored } from '../../../tools/galaxy-renderer/src/utils/withRestored';

describe('withRestored', () => {
  it('writes the paths under its own prefix and leaves the rest alone', () => {
    const look = { map: { network: false, quality: { nearClouds: false, steps: 8 } } };

    const next = withRestored(look, 'document.look', {
      'document.look.map.quality.nearClouds': true,
      'view.exposure': 2,
    });

    expect(next).toEqual({ map: { network: false, quality: { nearClouds: true, steps: 8 } } });
    expect(look.map.quality.nearClouds).toBe(false);
  });
});
