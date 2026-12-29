import type { SelectionState } from '../store/SelectionState';

/**
 * The slot name shared by every selection surface (the `setSelectionRow` payload, `reextract`,
 * the re-anchor's write table): each `SelectionState` key that has a resolved row. `held` copies
 * `hover` for one drag and `pending` holds request ids, so neither is a slot.
 */
export type SelectionSlot = Exclude<keyof SelectionState, 'held' | 'pending'>;
