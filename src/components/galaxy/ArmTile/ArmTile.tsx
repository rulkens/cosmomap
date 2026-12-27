import { memo, useMemo } from 'react';
import type { GalaxyArmCurve } from '../../../@types/galaxy/GalaxyArmCurve';
import { armThumbPath } from '../../../utils/galaxy/structure/draw/armThumbPath';
import styles from './ArmTile.module.css';

export type ArmTileProps = {
  readonly curve: GalaxyArmCurve;
  readonly index: number;
  /** A spur's arm, by its number on the tiles; 0 for none. */
  readonly parent: number;
  readonly hover: boolean;
  readonly selected: boolean;
  readonly onSelect: (id: string) => void;
  readonly onHover: (id: string | null) => void;
};

/** One arm by its own shape; memoised, so a hover renders two tiles and not the list. */
function ArmTile(props: ArmTileProps) {
  const { curve, index } = props;
  const path = useMemo(() => armThumbPath(curve.nodes, 48, 36), [curve]);
  const colour = `var(--structure-${curve.kind === 'barLane' ? 'bar-lane' : curve.kind})`;
  return (
    <li>
      <button
        type="button"
        className={styles.root}
        data-hover={props.hover}
        aria-pressed={props.selected}
        aria-label={`${curve.kind} ${index + 1}`}
        title={props.parent === 0 ? curve.kind : `${curve.kind} of ${props.parent}`}
        onClick={() => props.onSelect(curve.id)}
        onPointerEnter={() => props.onHover(curve.id)}
        onPointerLeave={() => props.onHover(null)}
      >
        <svg width="48" height="36" aria-hidden="true">
          <path d={path} fill="none" stroke={colour} strokeWidth="1.5" />
        </svg>
        <span>{index + 1}</span>
      </button>
    </li>
  );
}

export default memo(ArmTile);
