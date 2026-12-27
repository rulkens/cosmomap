import { describe, expect, it } from 'vitest';
import { DEFAULT_FILM } from '../../../src/data/film/filmDefaults';
import { CINEMATIC_COLOUR_STRENGTH } from '../../../src/data/film/cinematicColourStrength.constants';
import { filmColourStrength } from '../../../src/utils/film/filmColourStrength';

describe('filmColourStrength', () => {
  it('is the measured colour with the look off, whatever the dial holds', () => {
    expect(filmColourStrength({ ...DEFAULT_FILM, enabled: false, colourStrength: 3 })).toBe(1);
  });

  it('follows the dial with the look on, from the cinematic default', () => {
    expect(filmColourStrength({ ...DEFAULT_FILM, enabled: true })).toBe(CINEMATIC_COLOUR_STRENGTH);
  });
});
