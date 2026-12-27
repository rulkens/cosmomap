import type { ReactNode } from 'react';
import { openInventedGalaxy } from '../../state/invent/openInventedGalaxy';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import GalaxyFileActions from '../GalaxyFileActions/GalaxyFileActions';
import GalaxyTypeGrid from '../GalaxyTypeGrid/GalaxyTypeGrid';
import InventButtons from '../InventButtons/InventButtons';
import ModelChangesButton from '../ModelChangesButton/ModelChangesButton';
import PresetPicker from '../PresetPicker/PresetPicker';
import EditStructureButton from '../EditStructureButton/EditStructureButton';
import styles from './GalaxySection.module.css';
import PanelRow from '../PanelRow/PanelRow';

/** GALAXY: which galaxy is open, whichever model draws it, and what can be done with it. */
function GalaxySection(): ReactNode {
  const dispatch = useAppDispatch();
  const model = useAppSelector((state) => state.document.look.model);
  const type = useAppSelector((state) => state.document.galaxy?.now.hubbleType ?? '');
  const seed = useAppSelector((state) => state.document.galaxy?.now.seed ?? 1);

  const handlePick = (hubbleType: string): void => {
    void openInventedGalaxy(dispatch, { hubbleType, seed, draw: {}, model });
  };

  return (
    <div className={styles.root}>
      <PresetPicker />
      <PanelRow label="Type">
        <span className={styles.type}>{type}</span>
      </PanelRow>
      <GalaxyTypeGrid type={type} onPick={handlePick} />
      <InventButtons />
      <div className={styles.actions}>
        <div className={styles.tools} data-group>
          <EditStructureButton />
          <GalaxyFileActions />
        </div>
        <ModelChangesButton />
      </div>
    </div>
  );
}

export default GalaxySection;
