import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import cx from 'classnames';
import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { PointAddress } from '../../../@types/recipe/PointAddress';
import { recipeDepthColour } from '../../utils/recipe/recipeDepthColour';
import styles from './DepthMap.module.css';

export type DepthMapProps = {
  readonly recipe: NebulaRecipe;
  /** The starless image the points were read off. */
  readonly src: string;
  readonly layer: number;
  readonly point: number | null;
  readonly onPick: (address: PointAddress) => void;
  readonly onAdd: (at: { x: number; y: number }) => void;
  readonly onMove: (at: { x: number; y: number }) => void;
  readonly onDelete: () => void;
};

function DepthMap({
  recipe,
  src,
  layer,
  point,
  onPick,
  onAdd,
  onMove,
  onDelete,
}: DepthMapProps): ReactNode {
  const dragging = useRef(false);
  const [width, height] = recipe.image.sizePx;

  const imagePx = (event: PointerEvent<SVGSVGElement>): { x: number; y: number } => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * height,
    };
  };
  const press = (event: PointerEvent<SVGSVGElement>): void => {
    if (event.button !== 0) return;
    dragging.current = true;
    event.currentTarget.setPointerCapture(event.pointerId);
    // A press on a point has picked it already.
    if (!(event.target instanceof SVGCircleElement)) onAdd(imagePx(event));
  };
  const drag = (event: PointerEvent<SVGSVGElement>): void => {
    if (dragging.current) onMove(imagePx(event));
  };
  const release = (): void => {
    dragging.current = false;
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key !== 'Backspace' && event.key !== 'Delete') return;
    event.preventDefault();
    onDelete();
  };

  return (
    <figure className={styles.root}>
      <svg
        className={styles.map}
        viewBox={`0 0 ${width} ${height}`}
        tabIndex={0}
        role="application"
        aria-label="Depth points on the image. Click to add one, drag to move, Backspace to delete."
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={key}
      >
        <image href={src} width={width} height={height} />
        {recipe.layers.map((entry, i) =>
          entry.points.map(([x, y, z], index) => {
            const colour = recipeDepthColour(z, recipe.zRangePc);
            const measured = entry.basis === 'measured';
            const picked = i === layer && index === point;
            return (
              <circle
                key={`${entry.name}:${index}`}
                className={cx(styles.point, i !== layer && styles.other, picked && styles.picked)}
                cx={x}
                cy={y}
                r={picked ? 17 : 12}
                style={measured ? { fill: colour } : { stroke: colour }}
                data-basis={entry.basis}
                onPointerDown={() => onPick({ layer: i, index })}
              />
            );
          }),
        )}
      </svg>
      <figcaption className={styles.legend}>
        ● measured ○ modelled · warm near, cool far
        <br />
        Click adds, drag moves, ⌫ deletes
      </figcaption>
    </figure>
  );
}

export default DepthMap;
