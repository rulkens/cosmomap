/**
 * The one cue write path. A bare show address writes the section switch, so every show
 * entry's cluster needs one; a scoped "on" writes the section too.
 */

import { describe, it, expect } from 'vitest';
import { setVisibilityActionsFor } from '../../../src/utils/visibility/setVisibilityActionsFor';
import { setVisibility } from '../../../src/state/settings/setVisibilityAction';
import { APP_VISIBILITY_REGISTRY } from '../../../src/compositions/appVisibility';
import { settingsClusterOf } from '../../../src/utils/visibility/settingsClusterOf';
import { visibilityClusterOf } from '../../../src/utils/visibility/visibilityClusterOf';
import { INITIAL_SETTINGS } from '../../../src/state/settings/initialSettings';

const payloadsOf = (arg: Parameters<typeof setVisibilityActionsFor>[0]) =>
  setVisibilityActionsFor(arg, false).map((a) => a.payload);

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
    expect(setVisibilityActionsFor('label:structure:void', true, 2000)).toEqual([
      setVisibility({
        cluster: 'structures',
        item: 'void',
        field: 'labelEnabled',
        on: true,
        overMs: 2000,
      }),
    ]);
  });
});

describe('setVisibilityActionsFor on one item', () => {
  it('turning one item on switches the section on too, so the item shows', () => {
    expect(setVisibilityActionsFor('survey:sdss', true).map((a) => a.payload)).toEqual([
      { cluster: 'galaxyCatalogs', field: 'enabled', on: true },
      { cluster: 'galaxyCatalogs', item: 'sdss', field: 'enabled', on: true },
    ]);
  });

  it('turning an item off, or writing a caption, leaves the section alone', () => {
    expect(setVisibilityActionsFor('survey:sdss', false)).toHaveLength(1);
    expect(setVisibilityActionsFor('label:famousGalaxy:famousGalaxy', true)).toHaveLength(1);
  });
});
