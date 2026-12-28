import { describe, it, expect } from 'vitest';
import { pickVolumePyramidFormat } from '../../../src/utils/volume/pickVolumePyramidFormat';

import type { VolumeChannels } from '../../../src/@types/data/volume/VolumeChannels';

const pick = (channels: VolumeChannels, ...features: string[]) =>
  pickVolumePyramidFormat(new Set(features), channels).format;

describe('pickVolumePyramidFormat', () => {
  it('ASTC needs both ASTC features', () => {
    expect(pick('r', 'texture-compression-astc', 'texture-compression-astc-sliced-3d')).toBe(
      'astc6',
    );
    expect(pick('r', 'texture-compression-astc')).toBe('r8');
  });

  it('BC4 needs both BC4 features', () => {
    expect(pick('r', 'texture-compression-bc', 'texture-compression-bc-sliced-3d')).toBe('bc4');
    expect(pick('r', 'texture-compression-bc')).toBe('r8');
  });

  it('ASTC wins when both families are present', () => {
    expect(
      pick(
        'r',
        'texture-compression-bc',
        'texture-compression-bc-sliced-3d',
        'texture-compression-astc',
        'texture-compression-astc-sliced-3d',
      ),
    ).toBe('astc6');
  });

  it('no features picks r8', () => {
    expect(pick('r')).toBe('r8');
  });

  it('RGBA takes BC7 where a single channel takes BC4', () => {
    const bc = ['texture-compression-bc', 'texture-compression-bc-sliced-3d'];
    expect(pick('rgba', ...bc)).toBe('bc7');
    expect(pick('r', ...bc)).toBe('bc4');
  });

  it('RGBA without features picks rgba8', () => {
    expect(pick('rgba')).toBe('rgba8');
  });
});
