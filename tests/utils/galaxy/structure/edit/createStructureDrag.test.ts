// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import type { StructureCommand } from '../../../../../src/@types/galaxy/edit/StructureCommand';
import type { StructureSnapshot } from '../../../../../src/@types/galaxy/edit/StructureSnapshot';
import { applyStructureCommand } from '../../../../../src/utils/galaxy/structure/edit/applyStructureCommand';
import { createStructureDrag } from '../../../../../src/utils/galaxy/structure/edit/createStructureDrag';
import { arm, editorOn, picked, RULES } from './editorOn';

/** A drag over one picked arm, and what it asked for. */
function dragged() {
  const curve = arm('arm-1', 0, 3);
  let now: StructureSnapshot = editorOn([curve], RULES, { pick: picked('arm-1') });
  const commands: StructureCommand[] = [];
  const drag = createStructureDrag({
    read: () => now,
    apply: (command, from) => {
      commands.push(command);
      const { drawing, editing } = applyStructureCommand(
        from.drawing,
        from.editing,
        command,
        RULES,
      );
      now = { drawing, editing };
    },
    end: () => {},
    cancelled: () => {},
  });
  return { drag, curve, commands, now: () => now };
}

describe('createStructureDrag', () => {
  it('makes one command of any number of moves in a frame', () => {
    const { drag, commands } = dragged();
    drag.grab({ type: 'node', node: 1 });
    commands.length = 0;
    for (const radius of [0.6, 0.7, 0.8]) drag.point({ angle: 0.5, radius });
    drag.release();
    expect(commands).toEqual([{ type: 'movePoint', to: { angle: 0.5, radius: 0.8 } }]);
  });

  it('returns the same curve after a drag there and back', () => {
    const { drag, curve, now } = dragged();
    const from = curve.nodes[1]!;
    drag.grab({ type: 'node', node: 1 });
    drag.point({ angle: 0.9, radius: 0.9 });
    drag.point({ angle: from.angle, radius: from.radius });
    drag.release();
    expect(now().drawing.arms[0]).toBe(curve);
  });

  it('moves the arm and adds no point on a Shift press of the picked line', () => {
    const { drag, curve, commands, now } = dragged();
    drag.pressLine(0.5, { angle: 0.25, radius: 0.5 }, true);
    drag.point({ angle: 0.45, radius: 0.5 });
    drag.release();
    expect(commands.map((c) => c.type)).toEqual(['moveArm']);
    const { nodes } = now().drawing.arms[0]!;
    expect(nodes).toHaveLength(curve.nodes.length);
    expect(nodes[0]!.angle - curve.nodes[0]!.angle).toBeCloseTo(0.2);
  });
});
