/**
 * rankPaletteMatches — the command palette's pure ranking pipeline over a non-empty query.
 * Primary named objects share one score-sorted list, so an exact "earth" outranks a row that only
 * matched it in its description; `catalog` rows are capped and appended. Sky rows: typed
 * coordinates lead, each place match is followed by its own "Sky from" row, and "Sky from here"
 * competes by name only while entry is on offer (spec §4.2).
 */
import { scoreNameMatch } from './scoreNameMatch';
import { APP_EXHIBIT_REGISTRY } from '../../compositions/appExhibits';
import { APP_TOUR_REGISTRY } from '../../compositions/appTours';
import { EARTH_PLACES } from '../../data/palette/earthPlaces';
import { parseLatLonQuery } from '../geo/parseLatLonQuery';
import { skySpotFromLonLat } from '../geo/skySpotFromLonLat';
import { asSceneBodyId } from '../scene/asSceneBodyId';
import type { ScoredRow } from '../../@types/palette/ScoredRow';
import type { LayerSearchEntry } from '../../@types/engine/layer/LayerSearchEntry';
import type { PaletteSkyContext } from '../../@types/palette/PaletteSkyContext';

/** Generic substrings like `MCG` match thousands of rows; uncapped, the palette would render a stuttering 5,000-row `<ul>`. */
const MAX_CATALOG_RESULTS = 50;

/** Added to every primary row; catalog rows are listed after them whatever they score. */
const PRIMARY_TIEBREAK = 5;

/** Typed coordinates are as exact as a query gets: an exact name match's score. */
const COORDINATES_SCORE = 1000 + PRIMARY_TIEBREAK;

const EARTH = asSceneBodyId('earth');
const SKY_HERE_NAMES = ['Sky from here', 'Look up from here'];

export function rankPaletteMatches(
  layerRows: readonly LayerSearchEntry[],
  query: string,
  sky: PaletteSkyContext,
): ScoredRow[] {
  if (query.trim().length === 0) return [];

  const primaryLayerScored: ScoredRow[] = [];
  const catalogScored: ScoredRow[] = [];
  for (const entry of layerRows) {
    const raw = scoreNameMatch(entry, query);
    if (raw === 0) continue;
    if (entry.class === 'primary') {
      primaryLayerScored.push({ kind: 'layer', entry, score: raw + PRIMARY_TIEBREAK });
    } else {
      catalogScored.push({ kind: 'layer', entry, score: raw });
    }
  }

  // Scored on the registry label alone (spec §7.4), so a focus card never duplicates the object
  // it takes over to. `Tour.dev` tours are harnesses and stay out of search.
  const exhibitScored: ScoredRow[] = Object.values(APP_EXHIBIT_REGISTRY)
    .map<ScoredRow>((exhibit) => {
      const raw = scoreNameMatch({ names: [exhibit.label] }, query);
      return { kind: 'exhibit', exhibit, score: raw > 0 ? raw + PRIMARY_TIEBREAK : 0 };
    })
    .filter((s) => s.score > 0);

  const tourScored: ScoredRow[] = Object.values(APP_TOUR_REGISTRY)
    .filter((tour) => tour.dev !== true)
    .map<ScoredRow>((tour) => {
      const raw = scoreNameMatch({ names: [tour.label] }, query);
      return { kind: 'tour', tour, score: raw > 0 ? raw + PRIMARY_TIEBREAK : 0 };
    })
    .filter((s) => s.score > 0);

  // Same score as its fly-to and right behind it, so the stable sort keeps the pair together.
  const placeScored: ScoredRow[] = EARTH_PLACES.flatMap<ScoredRow>((place) => {
    const raw = scoreNameMatch(place, query);
    if (raw === 0) return [];
    const score = raw + PRIMARY_TIEBREAK;
    const spot = skySpotFromLonLat(EARTH, place);
    return [
      { kind: 'place', entry: place, score },
      { kind: 'sky', spot, place, score },
    ];
  });

  const typed = parseLatLonQuery(query);
  const coordinatesScored: ScoredRow[] =
    typed === null
      ? []
      : [
          {
            kind: 'sky',
            spot: skySpotFromLonLat(sky.host, typed),
            place: null,
            score: COORDINATES_SCORE,
          },
        ];

  const hereRaw = sky.hereOpen ? scoreNameMatch({ names: SKY_HERE_NAMES }, query) : 0;
  const hereScored: ScoredRow[] =
    hereRaw > 0
      ? [{ kind: 'sky', spot: 'here', place: null, score: hereRaw + PRIMARY_TIEBREAK }]
      : [];

  // The sort is stable, so earlier arrays stay ahead on a score tie.
  const primaryScored = [
    ...coordinatesScored,
    ...primaryLayerScored,
    ...placeScored,
    ...hereScored,
    ...exhibitScored,
    ...tourScored,
  ].sort((a, b) => b.score - a.score);
  catalogScored.sort((a, b) => b.score - a.score);

  return [...primaryScored, ...catalogScored.slice(0, MAX_CATALOG_RESULTS)];
}
