import type { ReactNode } from 'react';
import cx from 'classnames';
import LayersIcon from '../../../../../src/components/icons/LayersIcon/LayersIcon';
import ParticlesIcon from '../../../../../src/components/icons/ParticlesIcon/ParticlesIcon';
import {
  GALAXY_MODEL_HINTS,
  GALAXY_MODEL_LABELS,
  GALAXY_MODEL_NAMES,
} from '../../data/galaxyModels';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { lookModelSet } from '../../state/slices/documentSlice';
import segments from '../segments.module.css';
import styles from './ModelSelect.module.css';
import FluxFieldIcon from '../../../../../packages/shared/src/components/icons/FluxFieldIcon/FluxFieldIcon';

const ICONS = { map: LayersIcon, field: FluxFieldIcon, sprites: ParticlesIcon };

/** The one model that draws, and whose settings the panel shows: all of them in sight. */
function ModelSelect(): ReactNode {
  const dispatch = useAppDispatch();
  const model = useAppSelector((state) => state.document.look.model);

  return (
    <div className={styles.root} role="radiogroup" aria-label="Model">
      {GALAXY_MODEL_NAMES.map((name) => {
        const ModelIcon = ICONS[name];
        return (
          <label
            key={name}
            className={cx(styles.segment, name === model && segments.picked)}
            title={GALAXY_MODEL_HINTS[name]}
          >
            <input
              type="radio"
              name="model"
              className={segments.radio}
              checked={name === model}
              onChange={() => dispatch(lookModelSet(name))}
            />
            <ModelIcon size={14} />
            {GALAXY_MODEL_LABELS[name]}
          </label>
        );
      })}
    </div>
  );
}

export default ModelSelect;
