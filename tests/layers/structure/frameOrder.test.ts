import { describe, it, expect } from 'vitest';
import { SCENE } from '../../../src/data/rendering/frameSections';
import { structureLayer } from '../../../src/layers/structure/layer';
import type { StructureRuntime } from '../../../src/layers/structure/@types/StructureRuntime';

describe('structure planners', () => {
  // The boot check throws on a mismatch, and core's own boot test stubs Layer planners.
  it('each has its plan row in SCENE', () => {
    const rows = SCENE.steps.flatMap((step) => (step.kind === 'plan' ? [step.name] : []));
    const planners = structureLayer.planners!({} as StructureRuntime);
    expect(rows).toEqual(expect.arrayContaining(planners.map((planner) => planner.name)));
  });
});
