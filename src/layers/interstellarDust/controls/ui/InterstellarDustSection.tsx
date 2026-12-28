/**
 * InterstellarDustSection — the dust Layer's settings: the view select, bound to the same setting as the DebugPanel's, whose sliders stay there.
 * Props only; `memo`'d so an unrelated parent re-render bails out.
 */

import { memo } from 'react';
import styles from '../../../../components/SettingsPanel/SettingsPanel.module.css';
import type { InterstellarDustView } from '../../@types/InterstellarDustView';
import { DUST_VIEW_OPTIONS } from '../data/dustViewOptions.constants';
import { DUST_VIEW_LABELS } from '../data/dustViewLabels.constants';

export type InterstellarDustSectionProps = {
  view: InterstellarDustView;
  onViewChange: (view: InterstellarDustView) => void;
};

function InterstellarDustSection({ view, onViewChange }: InterstellarDustSectionProps) {
  return (
    <>
      <div className={styles.panelRow}>
        <label htmlFor="interstellar-dust-view">View</label>
        <select
          id="interstellar-dust-view"
          className={styles.modeSelect}
          value={view}
          onChange={(e) => onViewChange(e.target.value as InterstellarDustView)}
        >
          {DUST_VIEW_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {DUST_VIEW_LABELS[option]}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}

export default memo(InterstellarDustSection);
