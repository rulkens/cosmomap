import type { ReactNode } from 'react';
import Button from '@cosmomap/shared/src/components/common/Button/Button';
import ParamSlider from '@cosmomap/shared/src/components/common/ParamSlider/ParamSlider';
import type { RecipePoint } from '../../../@types/recipe/RecipePoint';
import styles from './PointFields.module.css';

export type PointFieldsProps = {
  readonly point: RecipePoint;
  readonly zRangePc: readonly [far: number, near: number];
  /** False for a layer's last point. */
  readonly canDelete: boolean;
  readonly onDepth: (zPc: number) => void;
  readonly onDelete: () => void;
};

function PointFields({
  point: [x, y, z],
  zRangePc: [far, near],
  canDelete,
  onDepth,
  onDelete,
}: PointFieldsProps): ReactNode {
  return (
    <div className={styles.root}>
      <ParamSlider
        label="Depth, pc"
        path="recipe.layers.points.z"
        info="Towards the Sun from the cluster. Enter types a value."
        value={z}
        min={far}
        max={near}
        step={0.01}
        onChange={onDepth}
      />
      <div className={styles.row}>
        <span>
          x {x} · y {y}
        </span>
        <Button variant="ghost" disabled={!canDelete} onClick={onDelete}>
          Delete point ⌫
        </Button>
      </div>
    </div>
  );
}

export default PointFields;
