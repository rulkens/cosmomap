import { describe, it, expect } from 'vitest';
import { foldDiacritics } from '../../../src/utils/text/foldDiacritics';

describe('foldDiacritics', () => {
  it('strips accents and leaves letters that have no decomposition', () => {
    expect(foldDiacritics('Boötes, Søndermarken, København')).toBe(
      'Bootes, Søndermarken, København',
    );
  });
});
