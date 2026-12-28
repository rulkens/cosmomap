import type { CentrePartName } from '../../../src/layers/milkyWay/@types/galaxy/structure/CentrePartName';
import type { DiscMark } from './DiscMark';
import type { StructureEditing } from './StructureEditing';
import type { StructurePick } from './StructurePick';

/** Everything that can be asked of the editor's core. */
export type StructureCommand =
  /** Completes a waiting join or parent. */
  | { readonly type: 'press'; readonly pick: StructurePick | null }
  | { readonly type: 'tool'; readonly tool: StructureEditing['tool'] }
  /** `on`: the curve whose line was pressed. */
  | { readonly type: 'draftPoint'; readonly at: DiscMark; readonly on: string | null }
  | { readonly type: 'dropDraftPoint' }
  | { readonly type: 'finishDraft' }
  | { readonly type: 'addArm' }
  | { readonly type: 'addSpur' }
  | { readonly type: 'generateSpurs' }
  | { readonly type: 'stepBack' }
  | { readonly type: 'stepCurve'; readonly by: 1 | -1 }
  | { readonly type: 'stepPoint'; readonly by: 1 | -1 }
  | { readonly type: 'movePoint'; readonly to: DiscMark }
  | { readonly type: 'moveArm'; readonly from: DiscMark; readonly to: DiscMark }
  | { readonly type: 'insertPoint'; readonly at: number }
  | { readonly type: 'setPointWidth'; readonly node: number; readonly width: number }
  | { readonly type: 'scaleWidth'; readonly factor: number }
  | { readonly type: 'setMeanWidth'; readonly width: number }
  | {
      readonly type: 'setOutline';
      readonly part: CentrePartName;
      readonly handle: 'a' | 'b';
      readonly to: DiscMark;
    }
  | { readonly type: 'releaseOutline' }
  | { readonly type: 'addOrStepOutline' }
  | { readonly type: 'delete' }
  | { readonly type: 'split' }
  | { readonly type: 'cycleKind' }
  | { readonly type: 'parent' };
