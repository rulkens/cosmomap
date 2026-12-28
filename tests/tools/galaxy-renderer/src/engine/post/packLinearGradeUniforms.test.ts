import { describe, expect, it } from 'vitest';
import { packLinearGradeUniforms } from '../../../../../../tools/galaxy-renderer/src/engine/post/packLinearGradeUniforms';

describe('packLinearGradeUniforms', () => {
  const gainAt = (whiteBalanceK: number) =>
    packLinearGradeUniforms({ whiteBalanceK, tint: 0, saturation: 1 });

  it('is exactly identity at 6500 K, and cooler below it', () => {
    expect([...gainAt(6500)]).toEqual([1, 1, 1, 1]);
    const [r, , b] = gainAt(5000);
    expect(b! / r!).toBeGreaterThan(1.2);
  });
});
