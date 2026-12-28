/**
 * The one cue write path. A bare show address writes the section switch, so every show
 * entry's cluster needs one; a scoped "on" asks the reducer to reveal.
 */

import { describe, it, expect } from 'vitest';
import { setVisibilityActionsFor } from '../../../src/utils/visibility/setVisibilityActionsFor';
import { setVisibility } from '../../../src/state/settings/setVisibilityAction';
import { APP_VISIBILITY_REGISTRY } from '../../../src/compositions/appVisibility';
import { settingsClusterOf } from '../../../src/utils/visibility/settingsClusterOf';
import { visibilityClusterOf } from '../../../src/utils/visibility/visibilityClusterOf';
import type { VisibilityEntry } from '../../../src/@types/engine/layer/VisibilityEntry';
import { INITIAL_SETTINGS } from '../../../src/state/settings/initialSettings';
import settingsReducer from '../../../src/state/settings/settingsReducer';
import { parseLayerSwitches } from '../../../src/utils/url/parseLayerSwitches';
import type { EngineSettingsState } from '../../../src/@types/settings/EngineSettingsState';

type Arg = Parameters<typeof setVisibilityActionsFor>[0];

const payloadsOf = (arg: Arg) => setVisibilityActionsFor(arg, false).map((a) => a.payload);

describe('setVisibilityActionsFor', () => {
  it('a bare show address writes the section switch', () => {
    expect(payloadsOf('survey')).toEqual([
      { cluster: 'galaxyCatalogs', field: 'enabled', on: false },
    ]);
    expect(payloadsOf('starCatalog')).toEqual([
      { cluster: 'starCatalogs', field: 'enabled', on: false },
    ]);
  });

  it('every show entry has a section switch to write', () => {
    for (const entry of APP_VISIBILITY_REGISTRY) {
      if (!('key' in entry)) continue;
      const cluster = settingsClusterOf(INITIAL_SETTINGS, visibilityClusterOf(entry));
      expect(typeof cluster.enabled, entry.key).toBe('boolean');
      // A reveal switches off the cluster's other rows, so they must be the entry's items.
      const { items } = entry as VisibilityEntry;
      if (items !== undefined) {
        expect(Object.keys(cluster.items!).sort(), entry.key).toEqual([...items].sort());
      }
    }
  });

  it('a label address writes labelEnabled only, per item or on the cluster', () => {
    expect(payloadsOf('label:famousGalaxy')).toEqual([
      { cluster: 'galaxyCatalogs', item: 'famousGalaxy', field: 'labelEnabled', on: false },
    ]);
    expect(payloadsOf('label:milkyWay')).toEqual([
      { cluster: 'milkyWay', field: 'labelEnabled', on: false },
    ]);
  });

  it('a scoped address writes its one item, and overMs rides every write', () => {
    expect(setVisibilityActionsFor('label:cosmicStructure:void', true, 2000)).toEqual([
      setVisibility({
        cluster: 'cosmicStructures',
        item: 'void',
        field: 'labelEnabled',
        on: true,
        overMs: 2000,
      }),
    ]);
  });
});

describe('showing one item of a hidden layer', () => {
  const run = (from: EngineSettingsState, ...actions: Parameters<typeof settingsReducer>[1][]) =>
    actions.reduce(settingsReducer, from);
  const cue = (from: EngineSettingsState, arg: Arg, on: boolean) =>
    run(from, ...setVisibilityActionsFor(arg, on));
  const shownSurveys = ({ galaxyCatalogs }: EngineSettingsState) =>
    galaxyCatalogs.enabled
      ? Object.entries(galaxyCatalogs.items).flatMap(([id, item]) => (item.enabled ? [id] : []))
      : [];

  it('the documented link leaves only the famous galaxies', () => {
    const { switches } = parseLayerSwitches('-survey,survey:famousGalaxy');
    const opened = switches.reduce((s, { address, on }) => cue(s, address, on), INITIAL_SETTINGS);
    expect(shownSurveys(opened)).toEqual(['famousGalaxy']);
  });

  it('a second item shown joins the first', () => {
    const one = cue(cue(INITIAL_SETTINGS, 'survey', false), 'survey:sdss', true);
    expect(shownSurveys(cue(one, 'survey:glade', true)).sort()).toEqual(['glade', 'sdss']);
  });

  it('under a layer that is on, the other items stay', () => {
    const added = cue(INITIAL_SETTINGS, 'survey:desiDeep', true);
    expect(shownSurveys(added)).toEqual(
      [...shownSurveys(INITIAL_SETTINGS), 'desiDeep'].sort(
        (a, b) =>
          Object.keys(added.galaxyCatalogs.items).indexOf(a) -
          Object.keys(added.galaxyCatalogs.items).indexOf(b),
      ),
    );
  });

  it('a panel item toggle under a hidden layer writes that item alone', () => {
    const hidden = cue(INITIAL_SETTINGS, 'survey', false);
    const toggled = run(
      hidden,
      setVisibility({ cluster: 'galaxyCatalogs', item: 'desiDeep', field: 'enabled', on: true }),
    );
    expect(toggled.galaxyCatalogs.enabled).toBe(false);
    expect(toggled.galaxyCatalogs.items.sdss).toBe(hidden.galaxyCatalogs.items.sdss);
    expect(toggled.galaxyCatalogs.items.desiDeep.enabled).toBe(true);
  });

  it('turning an item off, or writing a caption, asks for no reveal', () => {
    expect(payloadsOf('survey:sdss')).toEqual([
      { cluster: 'galaxyCatalogs', item: 'sdss', field: 'enabled', on: false },
    ]);
    expect(
      setVisibilityActionsFor('label:famousGalaxy:famousGalaxy', true)[0]!.payload,
    ).not.toHaveProperty('reveal');
  });
});
