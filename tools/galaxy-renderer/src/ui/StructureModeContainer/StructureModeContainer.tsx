import type { ReactNode } from 'react';
import { useAppSelector } from '../../state/hooks';
import StructureMode, { type StructureModeProps } from '../StructureMode/StructureMode';

/** the structure mode, while it is on. */
function StructureModeContainer(props: StructureModeProps): ReactNode {
  const editing = useAppSelector((state) => state.ui.editingStructure);
  return editing ? <StructureMode {...props} /> : null;
}

export default StructureModeContainer;
