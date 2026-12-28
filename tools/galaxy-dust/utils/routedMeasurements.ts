import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';

/** What a photo's deprojection made: wrong for a galaxy it cannot lay flat or has no disc. */
const FROM_PHOTO = [
  'photoLight.json',
  'centre.json',
  'dustMap.json',
  'trace.json',
  'lineLight.json',
  'outline.json',
];

/** Of a steep disc's photo only the numbers hold: flattened, its maps are streaks. */
const MAPS_FROM_PHOTO = FROM_PHOTO.filter((file) => file !== 'centre.json');

/**
 * The files a galaxy is assembled from. A `spheroid.json` replaces what its photo made; an
 * `inclined.json` states its own numbers over the photo's and leaves the maps to be generated.
 */
export function routedMeasurements(
  files: Readonly<Record<string, GalaxyMeasurements>>,
): Readonly<Record<string, GalaxyMeasurements>> {
  const fitted = files['inclined.json'];
  if (fitted) {
    return Object.fromEntries(
      Object.entries(files).map(([file, values]) => [
        file,
        file === 'inclined.json'
          ? values
          : Object.fromEntries(
              Object.entries(values).filter(
                ([name]) =>
                  // What the fit in projection states, it states instead of the flattened photo.
                  !(name in fitted) &&
                  !(
                    MAPS_FROM_PHOTO.includes(file) &&
                    (name === 'arms' || name.startsWith('maps.'))
                  ),
              ),
            ),
      ]),
    );
  }
  if (!files['spheroid.json']) return files;
  return Object.fromEntries(Object.entries(files).filter(([file]) => !FROM_PHOTO.includes(file)));
}
