import { describe, it, expect } from 'vitest';
import { APP_LAYER_ROWS } from '../../src/compositions/appLayerRows';
import { APP_VISIBILITY_REGISTRY } from '../../src/compositions/appVisibility';

// The two nobody switches by hand: the disc is always drawn, the probes are a debug aid.
const NO_ROW = ['milkyWayDisk', 'probeSpheres'];

describe('APP_LAYER_ROWS', () => {
  it('has one row for every show entry', () => {
    const shown = APP_VISIBILITY_REGISTRY.flatMap((entry) => ('key' in entry ? [entry.key] : []));
    expect(APP_LAYER_ROWS.map((row) => row.toggle).sort()).toEqual(
      shown.filter((key) => !NO_ROW.includes(key)).sort(),
    );
  });
});
