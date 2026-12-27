import { useCallback, useRef, type ReactNode } from 'react';
import PickedCurve from '../../../../../src/components/galaxy/PickedCurve/PickedCurve';
import StructureArmList from '../../../../../src/components/galaxy/StructureArmList/StructureArmList';
import CurveIcon from '../../../../../packages/shared/src/components/icons/CurveIcon/CurveIcon';
import BugIcon from '../../../../../packages/shared/src/components/icons/BugIcon/BugIcon';
import SpiralIcon from '../../../../../src/components/icons/SpiralIcon/SpiralIcon';
import { centreParts } from '../../../../../src/utils/galaxy/structure/centreParts';
import { meanWidth } from '../../../../../src/utils/galaxy/structure/curves/meanWidth';
import type { StructureCommand } from '../../../../../src/@types/galaxy/edit/StructureCommand';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { editingChanged, strokeMoved, strokeOver } from '../../state/slices/structureSlice';
import { runStructureCommand } from '../../state/structure/runStructureCommand';
import { useStructureEnv } from '../../state/structure/useStructureEnv';
import PanelGroup from '../PanelGroup/PanelGroup';
import StructureUnderPicker from '../StructureUnderPicker/StructureUnderPicker';
import styles from './StructurePanel.module.css';

let widenings = 0;

/**
 * what the structure mode puts in the sidebar: the picked curve, the arms and
 * the debug views under the lines.
 */
function StructurePanel(): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const env = useStructureEnv();
  const hover = useAppSelector((s) => s.structure.editing.hover);
  const pickId = env?.editing.pick?.type === 'curve' ? env.editing.pick.id : null;
  // The width slider's own stroke is the one the panel follows.
  const widened = useAppSelector((s) => s.document.galaxy?.now.arms.find((c) => c.id === pickId));

  const run = useCallback(
    (command: StructureCommand) => {
      if (!store.getState().ui.structureHidden) runStructureCommand(store, command);
    },
    [store],
  );
  const select = useCallback(
    (id: string) => run({ type: 'press', pick: { type: 'curve', id, node: null } }),
    [run],
  );
  const point = useCallback(
    (hover: string | null) =>
      void dispatch(editingChanged({ ...store.getState().structure.editing, hover })),
    [dispatch, store],
  );
  const widening = useRef(false);
  const setWidth = useCallback(
    (width: number) => {
      const galaxy = store.getState().document.galaxy?.now;
      if (!galaxy || store.getState().ui.structureHidden) return;
      if (!widening.current) widenings++;
      widening.current = true;
      dispatch(strokeMoved({ from: galaxy, centre: null }));
      runStructureCommand(store, { type: 'setMeanWidth', width }, `structure-width-${widenings}`);
    },
    [dispatch, store],
  );
  const endWidth = useCallback(() => {
    widening.current = false;
    dispatch(strokeOver());
  }, [dispatch]);
  if (!env) return null;
  const curves = env.drawing.arms;
  const held = curves.find((c) => c.id === pickId);
  const pick = env.editing.pick;
  const outline =
    pick?.type === 'outline' && centreParts(env.drawing.centre)[pick.part] ? pick.part : null;

  return (
    <div className={styles.root}>
      <PanelGroup
        title={outline ? `Selected ${outline}` : 'Selected arm'}
        icon={<CurveIcon size={14} />}
      >
        <div className={styles.body}>
          <PickedCurve
            width={held ? meanWidth(widened ?? held) : null}
            onWidth={setWidth}
            onWidthEnd={endWidth}
          />
        </div>
      </PanelGroup>
      <PanelGroup
        title={`Arms ${curves.filter((c) => c.kind !== 'spur').length}`}
        icon={<SpiralIcon size={14} />}
      >
        <div className={styles.body}>
          <StructureArmList
            curves={curves}
            selected={pickId}
            hover={hover}
            onSelect={select}
            onHover={point}
          />
        </div>
      </PanelGroup>
      <PanelGroup title="Debug views" icon={<BugIcon size={14} />}>
        <div className={styles.body}>
          <StructureUnderPicker />
        </div>
      </PanelGroup>
    </div>
  );
}

export default StructurePanel;
