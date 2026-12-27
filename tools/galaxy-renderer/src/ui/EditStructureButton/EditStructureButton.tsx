import type { ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import EditIcon from '../../../../../packages/shared/src/components/icons/EditIcon/EditIcon';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { editingStructureSet } from '../../state/slices/uiSlice';

/** The way into and out of the galaxy's structure: its arms, bar and bulge drawn and moved. */
function EditStructureButton(): ReactNode {
  const dispatch = useAppDispatch();
  const editing = useAppSelector((state) => state.ui.editingStructure);
  const editable = useAppSelector(
    (state) => state.document.look.model === 'map' && state.document.galaxy !== null,
  );

  return (
    <ToolButton
      label="Edit structure"
      text="Edit structure"
      tip={editable ? undefined : 'Edit structure (works in Map)'}
      align="start"
      pressed={editing}
      disabled={!editable}
      icon={<EditIcon size={14} />}
      onClick={() => dispatch(editingStructureSet(!editing))}
    />
  );
}

export default EditStructureButton;
