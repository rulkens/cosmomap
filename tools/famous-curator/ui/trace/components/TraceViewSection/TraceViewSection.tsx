import { memo, useCallback, type ReactNode } from 'react';
import Slider from '../../../../../../packages/shared/src/components/common/Slider/Slider';
import LayerToggles from '../../../../../galaxy-editor/components/LayerToggles/LayerToggles';
import type { TraceViewSettings } from '../../../../@types/trace/TraceViewSettings';
import { DUST_SLIDER_FIELDS } from '../../data/dustSliderFields.constant';
import styles from './TraceViewSection.module.css';
import { VIEW_TOGGLES } from './data/viewToggles.constant';

export type TraceViewSectionProps = {
  readonly view: TraceViewSettings;
  readonly hasDust: boolean;
  readonly hasTrace: boolean;
  readonly onView: (patch: Partial<TraceViewSettings>) => void;
};

function TraceViewSection(props: TraceViewSectionProps): ReactNode {
  const { view, hasDust, hasTrace, onView } = props;
  const toggle = useCallback(
    (id: string) => {
      const key = id as (typeof VIEW_TOGGLES)[number][0];
      onView({ [key]: !view[key] });
    },
    [view, onView],
  );
  return (
    <fieldset className={styles.root}>
      <legend>View</legend>
      <LayerToggles
        rows={VIEW_TOGGLES.map(([key, label, keys, icon]) => ({
          id: key,
          label,
          keys,
          icon,
          checked: view[key],
          disabled: key === 'auto' ? !hasTrace : (key === 'dust' || key === 'coverage') && !hasDust,
        }))}
        onToggle={toggle}
      />
      <div className={styles.sliders}>
        {DUST_SLIDER_FIELDS.map(({ key, title, ...range }) => (
          <div key={key} title={title}>
            <Slider
              {...range}
              disabled={!hasDust}
              value={view[key]}
              onChange={(v) => onView({ [key]: v, dust: true })}
            />
          </div>
        ))}
      </div>
    </fieldset>
  );
}

export default memo(TraceViewSection);
