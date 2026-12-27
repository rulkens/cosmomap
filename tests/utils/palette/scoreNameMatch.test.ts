import { describe, it, expect } from 'vitest';
import { scoreNameMatch } from '../../../src/utils/palette/scoreNameMatch';

const M31 = {
  names: ['M31', 'NGC 224', 'Andromeda Galaxy'],
  description: 'The nearest large spiral galaxy.',
};
const NGC4565 = { names: ['NGC 4565', 'UGC 7772', 'MCG +04-30-006'] };

describe('scoreNameMatch', () => {
  it('scores exact, prefix, substring and description in that order', () => {
    expect(scoreNameMatch(M31, 'M31')).toBe(1003);
    expect(scoreNameMatch(M31, 'androm')).toBe(506);
    expect(scoreNameMatch(M31, 'galaxy')).toBe(106);
    expect(scoreNameMatch(M31, 'spiral')).toBe(16);
    expect(scoreNameMatch(M31, 'sombrero')).toBe(0);
  });

  it('ignores spaces and hyphens on both sides for exact and prefix', () => {
    expect(scoreNameMatch(NGC4565, 'ngc4565')).toBe(1007);
    expect(scoreNameMatch(NGC4565, 'ngc-4565')).toBe(1008);
    expect(scoreNameMatch(M31, 'm 31')).toBe(1004);
    expect(scoreNameMatch(NGC4565, 'ugc77')).toBe(505);
  });

  it('matches a name typed with or without its accents', () => {
    const voidRow = { names: ['Boötes Void'] };
    expect(scoreNameMatch(voidRow, 'bootes')).toBe(506);
    expect(scoreNameMatch(voidRow, 'boötes')).toBe(506);
    expect(scoreNameMatch(voidRow, 'boötes void')).toBe(1011);
    expect(scoreNameMatch({ names: ['Élodie'] }, 'elodie')).toBe(1006);
  });

  it('does not match a substring across a word gap', () => {
    expect(scoreNameMatch(NGC4565, 'c4565')).toBe(0);
  });

  it('a query of separators alone does not prefix-match every name', () => {
    expect(scoreNameMatch({ names: ['Mars'] }, '-')).toBe(0);
  });
});
