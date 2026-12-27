import type { StructureAction } from '../../../../../src/@types/galaxy/edit/StructureAction';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { runStructureCommand } from './runStructureCommand';
import { runStructureRequest } from './runStructureRequest';
import { structureEnvOf } from './structureEnvOf';

const REQUESTS: readonly string[] = ['undo', 'redo', 'hide', 'leave', 'faceOn'];

/** One action, as its key or its button asks for it. False where it is not to be had. */
export function runStructureAction(action: StructureAction, session: TraceSession): boolean {
  // Esc on a drag in hand puts it back and does nothing else.
  if (action.id === 'stepBack' && session.cancel()) return true;
  const env = structureEnvOf(session);
  if (!action.enabled(env)) return false;
  const out = action.run(env);
  if (!out) return true;
  if (REQUESTS.includes(out.type)) {
    runStructureRequest(session, out as Parameters<typeof runStructureRequest>[1]);
  } else {
    runStructureCommand(session, out as Parameters<typeof runStructureCommand>[1]);
  }
  return true;
}
