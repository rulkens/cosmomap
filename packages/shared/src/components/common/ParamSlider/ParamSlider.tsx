/**
 * ParamSlider — one tunable galaxy parameter: the app's `Slider` pill, an ⓘ
 * tip naming the state it writes, and an optional reseed die.
 *
 * A row of the panel grid (`panelGrid.module.css`): tip, pill, reset. The die sits in the pill.
 *
 * Label + value are the `Slider` pill's own; drawing them here too doubles them.
 */
import type { ReactNode } from 'react';
import cx from 'classnames';
import type { SliderDisplayed } from '../../../@types/components/SliderDisplayed';
import Slider from '../Slider/Slider';
import DiceIcon from '../../icons/DiceIcon/DiceIcon';
import InfoIcon from '../../icons/InfoIcon/InfoIcon';
import CompactInfoTip from '../CompactInfoTip/CompactInfoTip';
import styles from './ParamSlider.module.css';
import ResetButton from '../ResetButton/ResetButton';

export type ParamSliderProps = {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly format?: (value: number) => string;
  readonly displayed?: SliderDisplayed;
  readonly onChange: (value: number) => void;
  readonly onReseed?: () => void;
  /** Shows the row's reset; absent while there is nothing to go back to. */
  readonly onReset?: () => void;
  /** Hover/focus explainer, revealed from a ⓘ affordance ahead of the pill. */
  readonly info?: string;
  /**
   * Dotted store path this slider writes (`fieldTuning.arms.cloud.radialBias`),
   * in the same vocabulary the section copy control keys its payload by.
   * Required so a new slider cannot ship without naming its field, and
   * machine-readable so `sliderStatePaths.test.tsx` can resolve every one
   * against the real state and fail when a field is renamed out from under it.
   */
  readonly path: string;
  /** Behind the pill's text; see `Slider`'s `backdrop`. */
  readonly backdrop?: ReactNode;
  /** A sentence about the current value, in the tip and for a screen reader. */
  readonly note?: string;
  /** The tip's button in place of ⓘ, e.g. a mark for where the value came from. */
  readonly mark?: ReactNode;
};

function ParamSlider({
  label,
  value,
  min,
  max,
  step,
  format,
  displayed,
  onChange,
  onReseed,
  onReset,
  info,
  path,
  backdrop,
  note,
  mark = <InfoIcon size={14} />,
}: ParamSliderProps): ReactNode {
  return (
    <div className={styles.root}>
      <CompactInfoTip
        label={
          <>
            {info && <span className={styles.tipProse}>{info}</span>}
            {note && <span className={styles.tipProse}>{note}</span>}
            <code className={styles.tipPath}>{path}</code>
          </>
        }
        align="start"
      >
        <button type="button" className={styles.infoIcon} aria-label={`About ${label}`}>
          {mark}
        </button>
      </CompactInfoTip>
      <div className={cx(styles.main, onReseed && styles.seeded)}>
        <Slider
          label={label}
          value={value}
          min={min}
          max={max}
          step={step}
          format={format}
          displayed={displayed}
          onChange={onChange}
          backdrop={backdrop}
          description={note}
        />
        {onReseed && (
          <button
            type="button"
            className={styles.seedButton}
            onClick={onReseed}
            title="reroll this noise"
            aria-label={`Reroll ${label} noise`}
          >
            <DiceIcon size={14} />
          </button>
        )}
      </div>
      <ResetButton label={`Reset ${label.toLowerCase()}`} onReset={onReset} />
    </div>
  );
}

export default ParamSlider;
