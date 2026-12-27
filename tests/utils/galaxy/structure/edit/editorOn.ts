import type { GalaxyOutline } from '../../../../../src/@types/galaxy/GalaxyOutline';
import type { GalaxyArmCurve } from '../../../../../src/@types/galaxy/GalaxyArmCurve';
import type { StructureCommand } from '../../../../../src/@types/galaxy/edit/StructureCommand';
import type { StructureDrawing } from '../../../../../src/@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../../src/@types/galaxy/edit/StructureEditing';
import type { StructurePick } from '../../../../../src/@types/galaxy/edit/StructurePick';
import type { StructureRecut } from '../../../../../src/@types/galaxy/edit/StructureRecut';
import type { StructureRules } from '../../../../../src/@types/galaxy/edit/StructureRules';
import { applyStructureCommand } from '../../../../../src/utils/galaxy/structure/edit/applyStructureCommand';

export const RULES: StructureRules = {
  spursFollow: true,
  radius: [0.02, 1],
  outlineAxis: [0.01, 1],
  mapCurveIds: [],
  newArm: { width: 0.07, contrast: 0.8, look: null },
  spurs: {
    one: (_arms, _arm, root) => [root, { ...root, radius: root.radius + 0.1 }],
    missing: null,
  },
};

export const IDLE: StructureEditing = {
  pick: null,
  tool: 'select',
  draft: [],
  draftParent: null,
  hover: null,
  scrolled: null,
};

/** An arm at a steady pitch from `from`, `points` of them. */
export function arm(id: string, from = 0, points = 4): GalaxyArmCurve {
  const nodes = Array.from({ length: points }, (_, i) => ({
    angle: from + i * 0.5,
    radius: 0.2 * 1.2 ** i,
    width: 0.05,
    contrast: 0.5,
  }));
  return { id, kind: 'arm', parent: null, look: null, significance: 1, nodes };
}

/** A spur of `parent`, leaving its point `at`. */
export function spur(id: string, parent: GalaxyArmCurve, at = 1): GalaxyArmCurve {
  const root = parent.nodes[at]!;
  return {
    ...arm(id),
    kind: 'spur',
    parent: parent.id,
    nodes: [root, { ...root, angle: root.angle + 0.3, radius: root.radius + 0.08 }],
  };
}

export const picked = (id: string, node: number | null = null): StructurePick => ({
  type: 'curve',
  id,
  node,
});

/** The core with its state held, one command at a time. */
export function editorOn(
  arms: readonly GalaxyArmCurve[],
  rules: Partial<StructureRules> = {},
  editing: Partial<StructureEditing> = {},
  centre: readonly GalaxyOutline[] = [],
) {
  const all = { ...RULES, ...rules };
  let drawing: StructureDrawing = { arms, centre };
  let state: StructureEditing = { ...IDLE, ...editing };
  let recut: StructureRecut | null = null;
  return {
    get drawing() {
      return drawing;
    },
    get editing() {
      return state;
    },
    get recut() {
      return recut;
    },
    run(...commands: StructureCommand[]) {
      for (const command of commands) {
        ({ drawing, editing: state, recut } = applyStructureCommand(drawing, state, command, all));
      }
    },
    curve: (id: string) => drawing.arms.find((c) => c.id === id)!,
  };
}
