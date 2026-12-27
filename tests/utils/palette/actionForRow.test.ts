import { describe, it, expect } from 'vitest';
import { actionForRow } from '../../../src/utils/palette/actionForRow';
import { APP_EXHIBIT_REGISTRY } from '../../../src/compositions/appExhibits';
import { APP_TOUR_REGISTRY } from '../../../src/compositions/appTours';
import type { EarthPlace } from '../../../src/@types/palette/EarthPlace';

describe('actionForRow', () => {
  it('a layer row → a focus on its own id, verbatim', () => {
    const entry = { id: 'pgc-42038', names: ['NGC 4565'], class: 'catalog' as const };
    expect(actionForRow({ kind: 'layer', entry, score: 0 })).toEqual({
      kind: 'focus',
      focusId: 'pgc-42038',
    });
  });

  it('an exhibit row → an exhibit action carrying the registry id, not a focus', () => {
    const exhibit = APP_EXHIBIT_REGISTRY.cosmicWeb;
    expect(actionForRow({ kind: 'exhibit', exhibit, score: 0 })).toEqual({
      kind: 'exhibit',
      exhibitId: exhibit.id,
    });
  });

  it('a tour row → a tour action carrying the registry id, not a focus', () => {
    const tour = APP_TOUR_REGISTRY.grandTour;
    expect(actionForRow({ kind: 'tour', tour, score: 0 })).toEqual({
      kind: 'tour',
      tourId: tour.id,
    });
  });

  it('a place row → a flyTo action with its lon/lat/alt, verbatim', () => {
    const GIZA: EarthPlace = {
      id: 'giza',
      names: ['Giza', 'Pyramids of Giza'],
      lonDeg: 31.1342,
      latDeg: 29.9792,
      altKm: 3,
    };
    expect(actionForRow({ kind: 'place', entry: GIZA, score: 0 })).toEqual({
      kind: 'flyTo',
      lonDeg: 31.1342,
      latDeg: 29.9792,
      altKm: 3,
    });
  });
});
