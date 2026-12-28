/** What the grand tour shows of the surveys and structures, recorded before each had a section switch. */

import { describe, expect, it } from 'vitest';
import { APP_VISIBILITY_REGISTRY } from '../../../src/compositions/appVisibility';
import { grandTour } from '../../../src/compositions/tours/grandTour';
import { INITIAL_SETTINGS } from '../../../src/state/settings/initialSettings';
import { computeSceneEntering } from '../../../src/state/tour/computeSceneEntering';
import { visibilitySwitchOf } from '../../../src/utils/visibility/visibilitySwitchOf';
import type { VisibilityEntry } from '../../../src/@types/engine/layer/VisibilityEntry';
import type { EngineSettingsState } from '../../../src/@types/settings/EngineSettingsState';

const ENTRIES: readonly VisibilityEntry[] = APP_VISIBILITY_REGISTRY;
const KEYS: readonly string[] = ['survey', 'structureRing', 'milkyWayStructureRing'];

// Entry k is the scene entering beat k; the last is after the final beat.
const ALL =
  '2mrs famousGalaxy galaxy-cluster galaxy-group gc-cluster glade globular-cluster milliquas open-cluster sdss supercluster void';
const NEARBY = '2mrs famousGalaxy galaxy-group';
const FAR = '2mrs glade milliquas sdss';
const RECORDED = [
  ALL,
  ...['', '', '', '', '', ''],
  'famousGalaxy',
  NEARBY,
  NEARBY,
  NEARBY,
  '2mrs famousGalaxy galaxy-cluster glade sdss',
  '2mrs famousGalaxy galaxy-cluster glade sdss supercluster',
  'supercluster',
  'supercluster',
  '2mrs glade sdss supercluster void',
  FAR,
  FAR,
  FAR,
];

function visibleIds(settings: EngineSettingsState): string {
  return ENTRIES.flatMap((entry) =>
    'key' in entry && KEYS.includes(entry.key)
      ? (entry.items ?? []).filter((item) => visibilitySwitchOf(settings, entry, item))
      : [],
  )
    .sort()
    .join(' ');
}

describe('grand tour visibility', () => {
  it('shows the same surveys and structures entering every beat', () => {
    const seen = Array.from({ length: grandTour.beats.length + 1 }, (_, k) =>
      visibleIds({
        ...INITIAL_SETTINGS,
        ...computeSceneEntering(INITIAL_SETTINGS, grandTour.beats, k),
      } as EngineSettingsState),
    );
    expect(seen).toEqual(RECORDED);
  });
});
