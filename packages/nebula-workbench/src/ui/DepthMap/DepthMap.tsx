import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import cx from 'classnames';
import type { NebulaRecipe } from '../../../../../src/@types/data/nebula/NebulaRecipe';
import type { PointAddress } from '../../../@types/recipe/PointAddress';
import { nearestRecipePoint } from '../../utils/recipe/nearestRecipePoint';
import { recipeDepthColour } from '../../utils/recipe/recipeDepthColour';
import { POINT_REACH_PX } from './data/pointReachPx.constants';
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
  // The grabbed point's offset from the pointer, image px; null between drags.
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  const [width, height] = recipe.image.sizePx;

  const imagePx = (event: PointerEvent<SVGSVGElement>): { x: number; y: number } => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * width,
      y: ((event.clientY - box.top) / box.height) * height,
    };
  };
  const press = (event: PointerEvent<SVGSVGElement>): void => {
    // Before any pick, so an open depth box blurs and commits to the picked point. No scroll:
    // the map would move from under the pointer that is about to be read.
    event.currentTarget.focus({ preventScroll: true, focusVisible: false });
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const at = imagePx(event);
    const reach = (POINT_REACH_PX * width) / event.currentTarget.getBoundingClientRect().width;
    const hit = nearestRecipePoint(recipe.layers, at, reach);
    if (!hit) {
      grab.current = { dx: 0, dy: 0 };
      onAdd(at);
      return;
    }
    const [x, y] = recipe.layers[hit.layer]!.points[hit.index]!;
    grab.current = { dx: x - at.x, dy: y - at.y };
    onPick(hit);
  };
  const drag = (event: PointerEvent<SVGSVGElement>): void => {
    if (!grab.current) return;
    const at = imagePx(event);
    onMove({ x: at.x + grab.current.dx, y: at.y + grab.current.dy });
  };
  const release = (): void => {
    grab.current = null;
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
        onPointerDownCapture={press}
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
