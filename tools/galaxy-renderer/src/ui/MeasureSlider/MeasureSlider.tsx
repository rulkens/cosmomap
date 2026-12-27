import { useRef, type ReactNode } from 'react';
import ParamSlider from '../../../../../packages/shared/src/components/common/ParamSlider/ParamSlider';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import { SHAPE_DISTRIBUTIONS } from '../../../../../src/layers/milkyWay/document/data/shapeDistributions.constants';
import { shapeGroupOf } from '../../../../../src/layers/milkyWay/document/utils/shape/shapeGroupOf';
import SourceMarkIcon from '../../../../../packages/shared/src/components/icons/SourceMarkIcon/SourceMarkIcon';
import type { ShapeValueName } from '../../../../../src/layers/milkyWay/document/@types/ShapeValueName';
import type { MeasureRow } from '../../../@types/data/MeasureRow';
import { SOURCE_MARKS } from '../../data/sourceMarks';
import { nextEditStep } from '../../state/document/nextEditStep';
import { valueNameOfMeasure } from '../../state/document/valueNameOfMeasure';
import { useAppDispatch, useAppSelector } from '../../state/hooks';
import { galaxyEdited } from '../../state/slices/documentSlice';
import { measureText } from '../../utils/measureText';
import { shapeHintOfReal } from '../../utils/shapeHintOfReal';
import DistributionCurve from '../DistributionCurve/DistributionCurve';
import { useGalaxyValueRestore } from '../../state/useGalaxyValueRestore';
import styles from './MeasureSlider.module.css';

export type MeasureSliderProps = {
  readonly row: MeasureRow;
};

/** One slider of the open galaxy, in real units; nothing where the galaxy has no such part. */
function MeasureSlider({ row }: MeasureSliderProps): ReactNode {
  const dispatch = useAppDispatch();
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);
  const loaded = useAppSelector((state) => state.ui.loaded?.galaxy);
  // One drag or key press is one undo entry.
  const gesture = useRef('');
  const onReset = useGalaxyValueRestore([valueNameOfMeasure(row.name)]);
  const { read, write, unit } = GALAXY_MEASURES[row.name];
  const value = galaxy ? read(galaxy) : null;
  if (!galaxy || value === null || !write) return null;

  // The range holds the loaded value, and does not move during a drag.
  const held = (loaded && read(loaded)) ?? value;
  const range = { min: Math.min(row.min, held), max: Math.max(row.max, held) };
  const name = row.name as ShapeValueName;
  const group = shapeGroupOf(galaxy.hubbleType);
  const hint = SHAPE_DISTRIBUTIONS[group][name]
    ? shapeHintOfReal(group, name, value, range, (real) => real)
    : null;
  const source = galaxy.sources[valueNameOfMeasure(row.name)];
  const startGesture = (): void => {
    gesture.current = nextEditStep(row.name);
  };

  return (
    <div
      className={styles.root}
      onPointerDownCapture={startGesture}
      onKeyDownCapture={startGesture}
    >
      <ParamSlider
        label={row.label}
        value={value}
        min={range.min}
        max={range.max}
        step={row.step}
        format={(v) => measureText(unit, v)}
        backdrop={hint && <DistributionCurve curve={hint.curve} />}
        note={hint?.note}
        mark={source && <SourceMarkIcon size={14} shape={SOURCE_MARKS[source.kind]} />}
        info={[row.info, source && `${source.kind}: ${source.from}.`].filter(Boolean).join(' ')}
        path={`document.galaxy.now.${row.field ?? row.name}`}
        onReset={onReset}
        onChange={(v) =>
          dispatch(galaxyEdited({ galaxy: write(galaxy, v), step: gesture.current || row.name }))
        }
      />
    </div>
  );
}

export default MeasureSlider;
