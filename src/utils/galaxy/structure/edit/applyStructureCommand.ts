import type { StructureCommand } from '../../../../@types/galaxy/edit/StructureCommand';
import type { StructureDrawing } from '../../../../@types/galaxy/edit/StructureDrawing';
import type { StructureEditing } from '../../../../@types/galaxy/edit/StructureEditing';
import type { StructureResult } from '../../../../@types/galaxy/edit/StructureResult';
import type { StructureRules } from '../../../../@types/galaxy/edit/StructureRules';
import { addArm } from './addArm';
import { addSpur } from './addSpur';
import { curveCommand } from './curveCommand';
import { deleteCommand } from './deleteCommand';
import { generateSpurs } from './generateSpurs';
import { moveArm } from './moveArm';
import { pickCommand } from './pickCommand';
import { draftCommand } from './draftCommand';
import { outlineCommand } from './outlineCommand';
import { stepBack } from './stepBack';

/** The one place the structure is edited: what `command` makes of the drawing and the pick. */
export function applyStructureCommand(
  drawing: StructureDrawing,
  editing: StructureEditing,
  command: StructureCommand,
  rules: StructureRules,
): StructureResult {
  switch (command.type) {
    case 'press':
    case 'tool':
    case 'parent':
    case 'stepCurve':
    case 'stepPoint':
      return pickCommand(drawing, editing, command);
    case 'movePoint':
    case 'insertPoint':
    case 'setPointWidth':
    case 'scaleWidth':
    case 'setMeanWidth':
    case 'split':
    case 'cycleKind':
      return curveCommand(drawing, editing, command, rules);
    case 'delete':
      return deleteCommand(drawing, editing, rules);
    case 'moveArm':
      return moveArm(drawing, editing, command, rules);
    case 'addArm':
      return addArm(drawing, editing, rules);
    case 'addSpur':
      return addSpur(drawing, editing, rules);
    case 'generateSpurs':
      return generateSpurs(drawing, editing, rules);
    case 'draftPoint':
    case 'dropDraftPoint':
    case 'finishDraft':
      return draftCommand(drawing, editing, command, rules);
    case 'setOutline':
    case 'releaseOutline':
    case 'addOrStepOutline':
      return outlineCommand(drawing, editing, command, rules);
    case 'stepBack':
      return stepBack(drawing, editing);
  }
}
