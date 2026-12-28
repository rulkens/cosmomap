import type { ReactNode } from 'react';
import type { FlowSettings } from '../../@types/FlowSettings';
import type { FlowFieldDefaults } from '../../@types/FlowFieldDefaults';
import { FLOW_SLIDER_FIELDS, flowSliderPatch } from '../data/flowFields';
import Slider from '../../../../../packages/shared/src/components/common/Slider/Slider';
import styles from './FlowRow.module.css';

export type FlowRowProps = {
  flow: FlowSettings;
  onChange: (patch: Partial<FlowFieldDefaults>) => void;
};

/** The slider knobs that surface in the explorer panel (just intensity today). */
const PANEL_SLIDERS = FLOW_SLIDER_FIELDS.filter((f) => f.surface === 'panel');

/**
 * The flow overlay's settings outside the Debug panel: its intensity slider, disabled while the
 * layer is off. The motion knobs are `FlowTuningSection`'s.
 */
function FlowRow({ flow, onChange }: FlowRowProps): ReactNode {
  const { enabled } = flow;
  return (
    <div className={styles.row}>
      {/* Panel-surface sliders (intensity today) — driven from the flow field
          registry so ranges/labels live in one place.  Disabled while the layer
          is off (no visible effect).  Compact `Slider` folds label + value
          readout into one pill (see common/Slider/Slider.tsx). */}
      {PANEL_SLIDERS.map((f) => (
        <div className={styles.sliderRow} key={f.key} title={f.title}>
          <Slider
            label={f.label}
            value={flow[f.key]}
            min={f.min}
            max={f.max}
            step={f.step}
            disabled={!enabled}
            format={f.format}
            onChange={(v) => onChange(flowSliderPatch(f.key, v))}
          />
        </div>
      ))}
    </div>
  );
}

export default FlowRow;
