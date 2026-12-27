import AddPointIcon from '../../../../../packages/shared/src/components/icons/AddPointIcon/AddPointIcon';
import ArmAddIcon from '../../../../../packages/shared/src/components/icons/ArmAddIcon/ArmAddIcon';
import ArmDrawIcon from '../../../../../packages/shared/src/components/icons/ArmDrawIcon/ArmDrawIcon';
import ArmJoinIcon from '../../../../../packages/shared/src/components/icons/ArmJoinIcon/ArmJoinIcon';
import ArmMoveIcon from '../../../../../packages/shared/src/components/icons/ArmMoveIcon/ArmMoveIcon';
import ArmSplitIcon from '../../../../../packages/shared/src/components/icons/ArmSplitIcon/ArmSplitIcon';
import BulgeIcon from '../../../../../packages/shared/src/components/icons/BulgeIcon/BulgeIcon';
import CurveKindIcon from '../../../../../packages/shared/src/components/icons/CurveKindIcon/CurveKindIcon';
import EyeIcon from '../../../../../packages/shared/src/components/icons/EyeIcon/EyeIcon';
import FaceOnIcon from '../../../../../packages/shared/src/components/icons/FaceOnIcon/FaceOnIcon';
import RedoIcon from '../../../../../packages/shared/src/components/icons/RedoIcon/RedoIcon';
import SelectIcon from '../../../../../packages/shared/src/components/icons/SelectIcon/SelectIcon';
import SpurAddIcon from '../../../../../packages/shared/src/components/icons/SpurAddIcon/SpurAddIcon';
import SpurParentIcon from '../../../../../packages/shared/src/components/icons/SpurParentIcon/SpurParentIcon';
import SpursGenerateIcon from '../../../../../packages/shared/src/components/icons/SpursGenerateIcon/SpursGenerateIcon';
import TrashIcon from '../../../../../packages/shared/src/components/icons/TrashIcon/TrashIcon';
import UndoIcon from '../../../../../packages/shared/src/components/icons/UndoIcon/UndoIcon';
import type { StructureAction } from '../../../../@types/galaxy/edit/StructureAction';
import type { StructureEnv } from '../../../../@types/galaxy/edit/StructureEnv';
import { nearestOnCurve } from '../../../../utils/galaxy/structure/curves/nearestOnCurve';
import { pickedCurve } from '../../../../utils/galaxy/structure/edit/pickedCurve';
import { pickedSpur } from '../../../../utils/galaxy/structure/edit/pickedSpur';
import { hasMissingSpurs } from '../utils/hasMissingSpurs';
import { nudgeCommand } from '../utils/nudgeCommand';

/** One press of the wider key, and screen px an arrow moves without and with Shift. */
const WIDEN = 1.15;
const NUDGE = 4;
const FAR_NUDGE = 24;

const held = (e: StructureEnv) => pickedCurve(e.drawing, e.editing);
const shownCurve = (e: StructureEnv) => (e.hidden ? null : held(e));
/** The picked arm, or null for every arm; false where something else is picked. */
const spurTarget = (e: StructureEnv): string | null | false => {
  if (!e.editing.pick) return null;
  const curve = held(e)?.curve;
  return curve?.kind === 'arm' && curve.id;
};

const nudges: readonly StructureAction[] = (
  [
    ['arrowup', 0, -1],
    ['arrowdown', 0, 1],
    ['arrowleft', -1, 0],
    ['arrowright', 1, 0],
  ] as const
).flatMap(([key, x, y]) =>
  (
    [
      ['', NUDGE],
      ['shift+', FAR_NUDGE],
    ] as const
  ).map(([prefix, px]) => ({
    id: `${prefix}${key}`,
    keys: [`${prefix}${key}`],
    label: 'Nudge the point or arm, else step curves',
    enabled: (e) => !e.hidden && nudgeCommand(e, x * px, y * px) !== null,
    run: (e) => nudgeCommand(e, x * px, y * px),
  })),
);

/** Every action of the structure editor, in toolbar order. */
export const STRUCTURE_ACTIONS: readonly StructureAction[] = [
  {
    id: 'select',
    keys: [],
    label: 'Select',
    icon: SelectIcon,
    tip: 'Pick and drag arms, points and outlines',
    enabled: (e) => !e.hidden,
    pressed: (e) => e.editing.tool === 'select',
    run: () => ({ type: 'tool', tool: 'select' }),
  },
  {
    id: 'draw',
    keys: ['a'],
    label: 'Draw arm or spur',
    icon: ArmDrawIcon,
    tip: 'Click points to draw a new arm or spur',
    enabled: (e) => !e.hidden,
    pressed: (e) => e.editing.tool === 'draw',
    run: () => ({ type: 'tool', tool: 'draw' }),
  },
  {
    id: 'move',
    keys: ['m'],
    label: 'Move arm',
    icon: ArmMoveIcon,
    tip: 'Drag the whole picked curve',
    enabled: (e) => shownCurve(e) !== null,
    pressed: (e) => e.editing.tool === 'move',
    run: () => ({ type: 'tool', tool: 'move' }),
  },
  {
    id: 'addArm',
    keys: ['shift+a'],
    label: 'Add arm',
    icon: ArmAddIcon,
    tip: 'Add a new arm to the galaxy',
    enabled: (e) => !e.hidden && e.drawing.arms.some((c) => c.kind === 'arm'),
    run: () => ({ type: 'addArm' }),
  },
  {
    id: 'addSpur',
    keys: ['shift+s'],
    label: 'Add spur',
    icon: SpurAddIcon,
    tip: 'Add a spur to the picked arm',
    enabled: (e) => !e.hidden && pickedSpur(e.drawing, e.editing, e.rules) !== null,
    run: () => ({ type: 'addSpur' }),
  },
  {
    id: 'generateSpurs',
    keys: ['g'],
    label: 'Generate spurs',
    icon: SpursGenerateIcon,
    tip: 'Fill the picked arm, or all arms, up to the usual number of spurs',
    shown: (e) => e.rules.spurs.missing !== null,
    enabled: (e) => {
      const target = spurTarget(e);
      if (e.hidden || target === false) return false;
      const { missing } = e.rules.spurs;
      return !!missing && hasMissingSpurs(missing, e.drawing.arms, target);
    },
    run: () => ({ type: 'generateSpurs' }),
  },
  {
    id: 'addPoint',
    keys: ['l'],
    label: 'Add point at the cursor',
    icon: AddPointIcon,
    tip: 'Add a point to the picked curve at the cursor',
    enabled: (e) => shownCurve(e) !== null && e.cursor !== null,
    run: (e) => {
      const curve = held(e)?.curve;
      if (!curve || !e.cursor) return null;
      return { type: 'insertPoint', at: nearestOnCurve(curve.nodes, e.cursor).at };
    },
  },
  {
    id: 'split',
    keys: ['s'],
    label: 'Split at point',
    icon: ArmSplitIcon,
    tip: 'Split the picked curve at the picked point',
    enabled: (e) => {
      const at = shownCurve(e);
      return !!at && at.node !== null && at.node > 0 && at.node < at.curve.nodes.length - 1;
    },
    run: () => ({ type: 'split' }),
  },
  {
    id: 'join',
    keys: ['o'],
    label: 'Join curves',
    icon: ArmJoinIcon,
    tip: 'Join the picked curve to another you click',
    enabled: (e) => shownCurve(e) !== null && e.drawing.arms.length > 1,
    pressed: (e) => e.editing.tool === 'join',
    run: () => ({ type: 'tool', tool: 'join' }),
  },
  {
    id: 'kind',
    keys: ['t'],
    label: 'Arm, spur or filament',
    icon: CurveKindIcon,
    tip: 'Change the picked curve between arm, spur and filament',
    enabled: (e) => shownCurve(e) !== null,
    run: () => ({ type: 'cycleKind' }),
  },
  {
    id: 'parent',
    keys: ['q'],
    label: 'Set or clear a spur’s arm',
    icon: SpurParentIcon,
    tip: 'Set or clear the arm the picked curve leaves',
    enabled: (e) => shownCurve(e) !== null,
    pressed: (e) => e.editing.tool === 'parent',
    run: () => ({ type: 'parent' }),
  },
  {
    id: 'centre',
    keys: ['r'],
    label: 'Bulge or bar',
    icon: BulgeIcon,
    tip: 'Add a bulge or bar, or pick the next one',
    enabled: (e) => !e.hidden,
    run: () => ({ type: 'addOrStepOutline' }),
  },
  {
    id: 'delete',
    keys: ['delete', 'backspace'],
    label: 'Delete',
    icon: TrashIcon,
    tip: 'Delete the picked point, curve or outline',
    enabled: (e) => !e.hidden && (e.editing.draft.length > 0 || e.editing.pick !== null),
    run: () => ({ type: 'delete' }),
  },
  {
    id: 'undo',
    keys: ['mod+z'],
    label: 'Undo',
    icon: UndoIcon,
    enabled: (e) => e.editing.draft.length > 0 || e.canUndo,
    run: (e) => (e.editing.tool === 'draw' ? { type: 'dropDraftPoint' } : { type: 'undo' }),
  },
  {
    id: 'redo',
    keys: ['mod+shift+z'],
    label: 'Redo',
    icon: RedoIcon,
    // A draft has nothing to redo.
    enabled: (e) => e.editing.tool !== 'draw' && e.canRedo,
    run: () => ({ type: 'redo' }),
  },
  {
    id: 'hide',
    keys: ['tab'],
    label: 'Hide structure',
    icon: EyeIcon,
    tip: 'Hide or show all lines',
    enabled: () => true,
    pressed: (e) => e.hidden,
    run: () => ({ type: 'hide' }),
  },
  {
    id: 'faceOn',
    keys: ['f'],
    label: 'Face-on',
    icon: FaceOnIcon,
    tip: 'Turn the galaxy to face you',
    enabled: () => true,
    run: () => ({ type: 'faceOn' }),
  },
  {
    id: 'stepBack',
    keys: ['escape'],
    label: 'Step back',
    enabled: (e) => !e.hidden,
    run: ({ editing }) =>
      editing.tool === 'select' && !editing.pick ? { type: 'leave' } : { type: 'stepBack' },
  },
  {
    id: 'finish',
    keys: ['enter'],
    label: 'Finish the curve',
    enabled: (e) => !e.hidden && e.editing.draft.length > 1,
    run: () => ({ type: 'finishDraft' }),
  },
  {
    id: 'nextCurve',
    keys: ['j'],
    label: 'Next curve',
    enabled: (e) => !e.hidden && e.drawing.arms.length > 0,
    run: () => ({ type: 'stepCurve', by: 1 }),
  },
  {
    id: 'previousCurve',
    keys: ['k'],
    label: 'Previous curve',
    enabled: (e) => !e.hidden && e.drawing.arms.length > 0,
    run: () => ({ type: 'stepCurve', by: -1 }),
  },
  {
    id: 'nextPoint',
    keys: ['.'],
    label: 'Next point',
    enabled: (e) => shownCurve(e) !== null,
    run: () => ({ type: 'stepPoint', by: 1 }),
  },
  {
    id: 'previousPoint',
    keys: [','],
    label: 'Previous point',
    enabled: (e) => shownCurve(e) !== null,
    run: () => ({ type: 'stepPoint', by: -1 }),
  },
  {
    id: 'narrower',
    keys: ['-'],
    label: 'Narrower',
    enabled: (e) => shownCurve(e) !== null,
    run: () => ({ type: 'scaleWidth', factor: 1 / WIDEN }),
  },
  {
    id: 'wider',
    keys: ['=', '+'],
    label: 'Wider',
    enabled: (e) => shownCurve(e) !== null,
    run: () => ({ type: 'scaleWidth', factor: WIDEN }),
  },
  ...nudges,
];
