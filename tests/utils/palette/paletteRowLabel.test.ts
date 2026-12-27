import { describe, expect, it } from 'vitest';

import { paletteRowLabel } from '../../../src/utils/palette/paletteRowLabel';
import { APP_EXHIBIT_REGISTRY } from '../../../src/compositions/appExhibits';
import { APP_TOUR_REGISTRY } from '../../../src/compositions/appTours';
import type { ScoredRow } from '../../../src/@types/palette/ScoredRow';

describe('paletteRowLabel', () => {
  it('names every ScoredRow kind', () => {
    const cases: [ScoredRow, string, string][] = [
      [
        { kind: 'exhibit', exhibit: APP_EXHIBIT_REGISTRY.cosmicWeb, score: 0 },
        APP_EXHIBIT_REGISTRY.cosmicWeb.label,
        'Exhibit',
      ],
      [
        { kind: 'tour', tour: APP_TOUR_REGISTRY.grandTour, score: 0 },
        APP_TOUR_REGISTRY.grandTour.label,
        'Tour',
      ],
      [
        {
          kind: 'place',
          entry: { id: 'giza', names: ['Giza', 'Pyramids'], lonDeg: 31, latDeg: 30, altKm: 3 },
          score: 0,
        },
        'Giza',
        'Place',
      ],
      [
        {
          kind: 'layer',
          entry: { id: 'voyager-1', names: ['Voyager 1'], class: 'primary' },
          score: 0,
        },
        'Voyager 1',
        'Object',
      ],
      [
        { kind: 'layer', entry: { id: 'pgc-1', names: [], class: 'catalog' }, score: 0 },
        '(unnamed)',
        'Object',
      ],
      [
        {
          kind: 'layer',
          entry: { id: 'body-mars', names: ['Mars'], class: 'primary', chip: 'Solar System' },
          score: 0,
        },
        'Mars',
        'Solar System',
      ],
    ];
    for (const [row, name, kind] of cases) expect(paletteRowLabel(row)).toEqual({ name, kind });
  });
});
