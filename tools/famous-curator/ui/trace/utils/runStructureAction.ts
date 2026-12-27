import type { StructureCommand } from '../../../../galaxy-editor/@types/StructureCommand';
import type { StructureRequest } from '../../../../galaxy-editor/@types/StructureRequest';
import type { StructureAction } from '../../../../galaxy-editor/@types/StructureAction';
import type { TraceSession } from '../../../@types/trace/TraceSession';
import { structureCommanded } from '../../state/structure/structureCommanded';
import { runStructureRequest } from './runStructureRequest';
import { structureEnvOf } from './structureEnvOf';

// A record, so a new request type does not compile until it is listed.
const REQUESTS: Readonly<Record<StructureRequest['type'], true>> = {
  undo: true,
  redo: true,
  hide: true,
  leave: true,
  faceOn: true,
};

const isRequest = (out: StructureCommand | StructureRequest): out is StructureRequest =>
  Object.hasOwn(REQUESTS, out.type);

/**
 * One action, as its key or its button asks for it. False where it is not to be had. Edits of one
 * `step` are one undo step.
 */
export function runStructureAction(
  action: StructureAction,
  session: TraceSession,
  step?: string,
): boolean {
  // Esc on a drag in hand puts it back and does nothing else.
  if (action.id === 'stepBack' && session.cancel()) return true;
  const env = structureEnvOf(session);
  if (!action.enabled(env)) return false;
  const out = action.run(env);
  if (!out) return true;
  if (isRequest(out)) runStructureRequest(session, out);
  else session.dispatch(structureCommanded({ command: out, step }));
  return true;
}
