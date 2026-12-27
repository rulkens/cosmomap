import type { CompareState } from './CompareState';
import type { DebugState } from './DebugState';
import type { DocumentState } from './DocumentState';
import type { ExtrasState } from './ExtrasState';
import type { StructureState } from './StructureState';
import type { UiState } from './UiState';
import type { ViewState } from './ViewState';

export type AppState = {
  readonly document: DocumentState;
  readonly view: ViewState;
  readonly debug: DebugState;
  readonly compare: CompareState;
  readonly extras: ExtrasState;
  readonly ui: UiState;
  readonly structure: StructureState;
};
