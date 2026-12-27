import { memo, useEffect, useState } from 'react';
import type { GalaxyArmCurve } from '../../../../src/@types/galaxy/GalaxyArmCurve';
import ArmTile from '../ArmTile/ArmTile';
import styles from './StructureArmList.module.css';

export type StructureArmListProps = {
  readonly curves: readonly GalaxyArmCurve[];
  readonly selected: string | null;
  readonly hover: string | null;
  readonly onSelect: (id: string) => void;
  readonly onHover: (id: string | null) => void;
};

/**
 * Arms by their own shapes, the spurs folded below them; pointing at one lights it in the picture,
 * and the other way round. The count is the drawing's.
 */
function StructureArmList(props: StructureArmListProps) {
  const { curves, selected } = props;
  const [spursOpen, setSpursOpen] = useState(false);
  const spurSelected = curves.find((c) => c.id === selected)?.kind === 'spur';
  useEffect(() => {
    if (spurSelected) setSpursOpen(true);
  }, [spurSelected]);

  const tiles = (spurs: boolean) =>
    curves.map(
      (curve, i) =>
        (curve.kind === 'spur') === spurs && (
          <ArmTile
            key={i}
            curve={curve}
            index={i}
            parent={curves.findIndex((c) => c.id === curve.parent) + 1}
            hover={props.hover === curve.id}
            selected={selected === curve.id}
            onSelect={props.onSelect}
            onHover={props.onHover}
          />
        ),
    );
  const spurs = curves.filter((c) => c.kind === 'spur').length;

  return (
    <div className={styles.root}>
      {curves.length === 0 && <p>None yet. Draw one with a.</p>}
      <ul>{tiles(false)}</ul>
      {spurs > 0 && (
        <details open={spursOpen} onToggle={(e) => setSpursOpen(e.currentTarget.open)}>
          <summary>Spurs {spurs}</summary>
          <ul>{spursOpen && tiles(true)}</ul>
        </details>
      )}
    </div>
  );
}

export default memo(StructureArmList);
