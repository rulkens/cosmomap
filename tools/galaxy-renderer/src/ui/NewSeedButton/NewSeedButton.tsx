import type { ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import DiceIcon from '../../../../../packages/shared/src/components/icons/DiceIcon/DiceIcon';
import { freshRng } from '../../data/freshRng';
import { nextEditStep } from '../../state/document/nextEditStep';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { galaxyEdited } from '../../state/slices/documentSlice';

/** Another draw of the open galaxy's chance parts. */
function NewSeedButton(): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);

  return (
    <ToolButton
      icon={<DiceIcon size={14} />}
      label="New seed"
      text="New seed"
      tip="The same galaxy with another draw of its chance parts"
      align="end"
      disabled={!galaxy}
      onClick={() => {
        if (!galaxy) return;
        const seed = (freshRng()() * 1e9) | 0;
        dispatch(galaxyEdited({ galaxy: { ...galaxy, seed }, step: nextEditStep('seed') }));
      }}
    />
  );
}

export default NewSeedButton;
