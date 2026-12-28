import type { ReactNode } from 'react';
import ToolButton from '../../../../../packages/shared/src/components/common/ToolButton/ToolButton';
import ShuffleIcon from '../../../../../packages/shared/src/components/icons/ShuffleIcon/ShuffleIcon';
import { freshRng } from '../../data/freshRng';
import { randomInvention } from '../../data/randomInvention';
import { openInventedGalaxy } from '../../state/invent/openInventedGalaxy';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import NewSeedButton from '../NewSeedButton/NewSeedButton';
import styles from './InventButtons.module.css';

/** The two ways to draw again: another galaxy, or this one with other chance parts. */
function InventButtons(): ReactNode {
  const dispatch = useAppDispatch();
  const model = useAppSelector((state) => state.document.look.model);
  const type = useAppSelector((state) => state.document.galaxy?.now.hubbleType ?? '');

  const handleRandomize = (): void => {
    void openInventedGalaxy(dispatch, {
      ...randomInvention(freshRng(), type),
      model,
      random: true,
    });
  };

  return (
    <div className={styles.root} data-group>
      <ToolButton
        icon={<ShuffleIcon size={14} />}
        label="Randomize"
        text="Randomize"
        tip="Invent another galaxy of this type"
        align="start"
        primary
        onClick={handleRandomize}
      />
      <NewSeedButton />
    </div>
  );
}

export default InventButtons;
