import { STRUCTURE_ACTIONS } from '../../../../../src/components/galaxy/StructureToolbar/data/structureActions.constants';
import { actionForKey } from '../../../../../src/components/galaxy/StructureToolbar/utils/actionForKey';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import type { TraceViewSettings } from '../../../@types/trace/TraceViewSettings';
import { selectDisc } from '../../state/document/selectDisc';
import { stepRequested } from '../../state/list/listSlice';
import { selectDrawing } from '../../state/view/selectDrawing';
import {
  discEditorClosed,
  discEditorOpened,
  settingsChanged,
  zoomWasReset,
} from '../../state/view/viewSlice';
import { runStructureAction } from './runStructureAction';

/** The view's switches by key; Shift leaves the line layers' keys dead. */
const TOGGLES: Readonly<
  Record<string, { readonly name: keyof TraceViewSettings; readonly layer?: true }>
> = {
  c: { name: 'curves', layer: true },
  b: { name: 'bands', layer: true },
  h: { name: 'auto', layer: true },
  u: { name: 'ellipses', layer: true },
  i: { name: 'disc', layer: true },
  d: { name: 'dust' },
  v: { name: 'coverage' },
  e: { name: 'polar' },
};

/** One key press of the trace view. Returns false for a key it does not use. */
export function runTraceKey(
  e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>,
  session: TraceSession,
): boolean {
  const action = actionForKey(STRUCTURE_ACTIONS, e);
  if (action) return runStructureAction(action, session, `key:${action.id}`);
  if (e.metaKey || e.ctrlKey || e.altKey) return false;

  const key = e.key.toLowerCase();
  const { dispatch } = session;
  const state = session.getState();
  const { view, subject } = state;
  const setView = (patch: Partial<TraceViewSettings>): void =>
    void dispatch(settingsChanged(patch));

  const toggle = TOGGLES[key];
  if (key === 'n' || key === 'p') {
    // The drag in hand is this galaxy's: it lands before the step's save.
    session.release();
    dispatch(stepRequested(key === 'n' ? 1 : -1));
  } else if (toggle && !(toggle.layer && e.shiftKey)) {
    setView({ [toggle.name]: !view.settings[toggle.name] });
  } else if (key === 'w') setView({ wipe: view.settings.wipe > 0 ? 0 : 0.5, dust: true });
  else if (key === '[' || key === ']')
    setView({ seamDeg: view.settings.seamDeg + (key === '[' ? -30 : 30) });
  else if (key === 'z') dispatch(zoomWasReset());
  else if (key === 'y' && !view.hidden) {
    // Only where the recipe has no disk, and one is drawn to go back to.
    if (subject.subject && !subject.subject.photo.disc && selectDisc(state)) {
      dispatch(selectDrawing(state) ? discEditorClosed() : discEditorOpened());
    }
  } else return false;
  return true;
}
