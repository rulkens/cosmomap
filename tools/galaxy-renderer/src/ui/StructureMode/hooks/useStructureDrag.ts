import { useState } from 'react';
import { createStructureDrag } from '../../../../../../src/utils/galaxy/structure/edit/createStructureDrag';
import type { GalaxySnapshot } from '../../../../@types/structure/GalaxySnapshot';
import type { AppStore } from '../../../state/createStore';
import { useAppStore } from '../../../state/hooks';
import { editCancelled } from '../../../state/slices/documentSlice';
import { editingChanged, strokeMoved, strokeOver } from '../../../state/slices/structureSlice';
import { runStructureCommand } from '../../../state/structure/runStructureCommand';
import { structureSnapshotOf } from '../../../state/structure/structureSnapshotOf';

/** The shared drag on this store: one gesture, of the pointer or the wheel, is one undo step. */
function dragOn({ getState, dispatch }: AppStore) {
  let gesture = 0;
  const over = (): void => {
    gesture++;
    dispatch(strokeOver());
    const { editing } = getState().structure;
    if (editing.scrolled !== null) dispatch(editingChanged({ ...editing, scrolled: null }));
  };
  return createStructureDrag({
    // A drag is only ever in hand over an open galaxy.
    read: () => structureSnapshotOf(getState())!,
    apply: (command, from, step) => {
      const snapshot = from as GalaxySnapshot;
      const id = `structure-${step}-${gesture}`;
      const result = runStructureCommand({ getState, dispatch }, command, id, snapshot);
      const centre = command.type === 'setOutline' ? (result?.drawing.centre ?? null) : null;
      dispatch(strokeMoved({ from: snapshot.galaxy, centre }));
    },
    end: over,
    // Only a pointer's drag can be given up.
    cancelled: () => {
      dispatch(editCancelled(`structure-drag-${gesture}`));
      over();
    },
  });
}

export function useStructureDrag(): ReturnType<typeof createStructureDrag> {
  const store = useAppStore();
  const [drag] = useState(() => dragOn(store));
  return drag;
}
