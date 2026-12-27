import { useMemo, type ReactNode } from 'react';
import type { ModelChanges } from '../../../@types/state/ModelChanges';
import { documentChanges } from '../../state/document/documentChanges';
import { nextEditStep } from '../../state/document/nextEditStep';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { GALAXY_MODEL_LABELS } from '../../data/galaxyModels';
import { debugPatched } from '../../state/slices/debugSlice';
import { galaxyEdited, lookPatched } from '../../state/slices/documentSlice';
import { extrasCountSet, extrasToggled } from '../../state/slices/extrasSlice';
import { viewPatched } from '../../state/slices/viewSlice';
import ResetButton from '../../../../../packages/shared/src/components/common/ResetButton/ResetButton';
import styles from './ModelChangesButton.module.css';

/**
 * The reset for the whole model: every setting of the chosen model that is off the opened
 * document. It also says how many, for a screen reader.
 */
function ModelChangesButton(): ReactNode {
  const dispatch = useAppDispatch();
  const loaded = useAppSelector((state) => state.ui.loaded);
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const look = useAppSelector((state) => state.document.look);
  const view = useAppSelector((state) => state.view);
  const debug = useAppSelector((state) => state.debug);
  const extras = useAppSelector((state) => state.extras);
  const changes = useMemo(
    (): ModelChanges =>
      loaded && galaxy
        ? documentChanges({ loaded, galaxy, look, view, debug, extras })
        : { count: 0 },
    [loaded, galaxy, look, view, debug, extras],
  );

  const handleReset = (): void => {
    if (changes.galaxy) {
      dispatch(galaxyEdited({ galaxy: changes.galaxy, step: nextEditStep('reset:model') }));
    }
    if (changes.look) dispatch(lookPatched(changes.look));
    if (changes.view) dispatch(viewPatched(changes.view));
    if (changes.debug) dispatch(debugPatched(changes.debug));
    const { enabled, count } = changes.extras ?? {};
    if (enabled !== undefined) dispatch(extrasToggled(enabled));
    if (count !== undefined) dispatch(extrasCountSet(count));
  };

  const { count } = changes;
  const said = `${count} ${count === 1 ? 'setting' : 'settings'} changed`;
  const model = GALAXY_MODEL_LABELS[look.model];

  return (
    <>
      <span role="status" className={styles.status}>
        {count > 0 && said}
      </span>
      <ResetButton
        label={`Reset all ${model} settings (${count} changed)`}
        onReset={count > 0 ? handleReset : undefined}
      />
    </>
  );
}

export default ModelChangesButton;
