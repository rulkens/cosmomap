import type { ReactNode } from 'react';
import { GALAXY_MEASURES } from '../../../../../src/layers/milkyWay/document/data/galaxyMeasures.constants';
import type { MeasurePart } from '../../../@types/data/MeasurePart';
import type { MeasureRow } from '../../../@types/data/MeasureRow';
import { valueNameOfMeasure } from '../../state/document/valueNameOfMeasure';
import MeasureSlider from '../MeasureSlider/MeasureSlider';
import PanelGroup from '../PanelGroup/PanelGroup';
import styles from './MeasureGroup.module.css';
import { useAppSelector } from '../../state/hooks';
import { useGalaxyValueRestore } from '../../state/useGalaxyValueRestore';
import { useRestore } from '../../state/useRestore';

export type MeasureGroupProps = {
  readonly title: string;
  readonly icon: ReactNode;
  readonly info?: string;
  readonly rows?: readonly MeasureRow[];
  /** In place of `rows`: named runs under the one header and reset. */
  readonly parts?: readonly MeasurePart[];
  /** Controls of the group that are not galaxy values. */
  readonly children?: ReactNode;
  /** Their store paths, so the group's reset takes them along. */
  readonly paths?: readonly string[];
};

/** A titled block of galaxy sliders, its reset putting back these rows and controls alone. */
function MeasureGroup({
  title,
  icon,
  info,
  rows: flat = [],
  parts,
  children,
  paths = [],
}: MeasureGroupProps): ReactNode {
  const galaxy = useAppSelector((state) => state.document.galaxy?.now);

  const rows = parts ? parts.flatMap((part) => part.rows) : flat;
  // A galaxy without a bar has no bar rows, so no heading for them either.
  const has = (row: MeasureRow): boolean =>
    !galaxy || GALAXY_MEASURES[row.name].read(galaxy) !== null;
  const restoreValues = useGalaxyValueRestore(rows.map((row) => valueNameOfMeasure(row.name)));
  const restoreSettings = useRestore(paths);
  const onReset =
    restoreValues || restoreSettings
      ? () => {
          restoreValues?.();
          restoreSettings?.();
        }
      : undefined;
  if (!children && !rows.some(has)) return null;

  return (
    <PanelGroup title={title} icon={icon} info={info} onReset={onReset}>
      {flat.map((row) => (
        <MeasureSlider key={row.name} row={row} />
      ))}
      {parts
        ?.filter((part) => part.rows.some(has))
        .map((part) => (
          <div key={part.title} className={styles.rows} role="group" aria-label={part.title}>
            <div className={styles.part}>
              <span className={styles.icon}>{part.icon}</span>
              <span className={styles.name}>{part.title}</span>
            </div>
            {part.rows.map((row) => (
              <MeasureSlider key={row.name} row={row} />
            ))}
          </div>
        ))}
      {children}
    </PanelGroup>
  );
}

export default MeasureGroup;
