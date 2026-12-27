import { describe, expect, it } from 'vitest';
import { parseGalaxyTrace } from '../../../../tools/galaxy-renderer/src/presets/parseGalaxyTrace';

describe('parseGalaxyTrace', () => {
  it('takes a trace file and leaves a preset to the preset parser', () => {
    const node = { angle: 0, radius: 0.5, width: 0.05, contrast: 1 };
    const curves = [{ kind: 'arm', parent: null, significance: 1, nodes: [node] }];
    expect(parseGalaxyTrace(JSON.stringify({ curves }))).toEqual(curves);
    expect(parseGalaxyTrace(JSON.stringify({ p: { type: 'Sa' } }))).toBeNull();
    const broken = [{ ...curves[0], nodes: [{ ...node, width: null }] }];
    expect(parseGalaxyTrace(JSON.stringify({ curves: broken }))).toBeNull();
  });
});
