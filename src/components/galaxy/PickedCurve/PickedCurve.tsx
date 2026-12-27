/** The width of the picked curve. */
import { memo } from 'react';
import Slider from '../../../../packages/shared/src/components/common/Slider/Slider';
import styles from './PickedCurve.module.css';

export type PickedCurveProps = {
  /** Mean width, disc radii; null with no curve picked: disabled, so nothing below it moves. */
  readonly width: number | null;
  readonly onWidth: (width: number) => void;
  readonly onWidthEnd: () => void;
};

function PickedCurve({ width, onWidth, onWidthEnd }: PickedCurveProps) {
  const off = width === null;
  return (
    <div className={styles.root} onPointerUp={onWidthEnd} onKeyUp={onWidthEnd}>
      <Slider
        label="Width"
        disabled={off}
        value={width ?? 0.005}
        min={0.005}
        max={0.2}
        step={0.001}
        format={off ? () => '–' : undefined}
        onChange={onWidth}
      />
    </div>
  );
}

export default memo(PickedCurve);
