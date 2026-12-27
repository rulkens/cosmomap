/**
 * StructureSvg — the structure over the whole window, on the warped disc as the camera sees it:
 * handles and the picked line take presses, everything else is picked by a click on the canvas.
 */
import { useCallback, useMemo, type PointerEvent, type ReactNode } from 'react';
import StructureDrawing from '../../../../../src/components/galaxy/StructureDrawing/StructureDrawing';
import { useGhostPoint } from '../../../../../src/components/galaxy/StructureDrawing/hooks/useGhostPoint';
import type { DiscMark } from '../../../../../src/@types/galaxy/edit/DiscMark';
import type { DiscProjection } from '../../../../../src/@types/galaxy/edit/DiscProjection';
import type { StructureGrab } from '../../../../../src/@types/galaxy/edit/StructureGrab';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { createStructureDrag } from '../../../../../src/utils/galaxy/structure/edit/createStructureDrag';
import { pickedCurve } from '../../../../../src/utils/galaxy/structure/edit/pickedCurve';
import { pruneEditing } from '../../../../../src/utils/galaxy/structure/edit/pruneEditing';
import { centrePartName } from '../../../../../src/utils/galaxy/structure/centrePartName';
import { sampleCurve } from '../../../../../src/utils/galaxy/structure/curves/nodes/sampleCurve';
import { svgPath } from '../../../../../src/utils/galaxy/structure/draw/svgPath';
import { ellipsePoint } from '../../../../../src/utils/galaxy/structure/ellipsePoint';
import { useAppDispatch, useAppSelector, useAppStore } from '../../state/hooks';
import { editingChanged } from '../../state/slices/structureSlice';
import { runStructureCommand } from '../../state/structure/runStructureCommand';
import { drawingOfGalaxy } from '../../structure/drawingOfGalaxy';
import { pickableLinesOf } from '../../structure/pickableLinesOf';
import { useCanvasPick } from './hooks/useCanvasPick';
import { useHeldPointer } from './hooks/useHeldPointer';
import { useWidthWheel } from './hooks/useWidthWheel';
import styles from './StructureSvg.module.css';

export type StructureSvgProps = {
  readonly galaxy: Galaxy;
  readonly projection: DiscProjection;
  readonly width: number;
  readonly height: number;
  readonly drag: ReturnType<typeof createStructureDrag>;
};

const ignore = (): void => {};
const SHOWN = { curves: true, bands: true, ellipses: true, disc: true };
const NO_GHOSTS: Galaxy['maps']['curves'] = [];

function StructureSvg({ galaxy, projection, width, height, drag }: StructureSvgProps): ReactNode {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const stored = useAppSelector((s) => s.structure.editing);
  const tilted = useAppSelector((s) => s.structure.tilted);
  const heldCentre = useAppSelector((s) => s.structure.heldCentre);
  const hidden = useAppSelector((s) => s.ui.structureHidden);

  const drawing = useMemo(() => drawingOfGalaxy(galaxy), [galaxy]);
  const shown = useMemo(
    () => (heldCentre ? { ...drawing, centre: heldCentre } : drawing),
    [drawing, heldCentre],
  );
  const editing = useMemo(() => pruneEditing(drawing, stored), [drawing, stored]);
  // Near edge-on a pixel covers too much disc to edit: the lines show, the handles go.
  const drawn = useMemo(() => (tilted ? { ...editing, pick: null } : editing), [editing, tilted]);
  const place = useCallback((n: DiscMark) => projection.toScreen(n.angle, n.radius), [projection]);
  const picked = tilted ? null : (pickedCurve(drawing, editing)?.curve ?? null);
  const pressable = editing.tool === 'select' || editing.tool === 'move' ? picked : null;
  const ghost = useGhostPoint(pressable?.nodes ?? null, projection, 1);
  const follow = useHeldPointer(drag, projection);

  const onGrab = (grab: StructureGrab, e: PointerEvent<SVGElement>): void => {
    drag.grab(grab, e);
    if (e.button !== 0) return;
    const near = () => {
      if (grab.type === 'arm') return grab.from;
      if (grab.type === 'outline') {
        const outline = shown.centre.find((o) => centrePartName(shown.centre, o) === grab.part)!;
        return ellipsePoint(outline, grab.handle === 'a' ? 0 : 0.25);
      }
      return picked!.nodes[grab.node]!;
    };
    follow(near());
  };
  const onPress = (e: PointerEvent<SVGPathElement>): void => {
    if (e.button !== 0 || !pressable) return;
    const at = ghost.track(e.clientX, e.clientY, e.target);
    if (at === null) return;
    const node = pressable.nodes[Math.floor(at)]!;
    const mark = projection.fromScreen(e.clientX, e.clientY, node);
    if (!mark) return;
    ghost.hide();
    drag.pressLine(at, mark, e.shiftKey);
    follow(mark);
  };

  // Nothing is under the pointer while the lines are hidden.
  const pickable = useMemo(() => {
    let made: ReturnType<typeof pickableLinesOf> | null = null;
    return () => (made ??= hidden ? [] : pickableLinesOf(drawing, projection));
  }, [drawing, projection, hidden]);
  const curveOf = (index: number): string | null => {
    const pick = pickable()[index]?.pick;
    return pick?.type === 'curve' ? pick.id : null;
  };
  useCanvasPick(
    () => pickable().map((line) => line.points),
    (index, at) => {
      if (editing.tool === 'draw') {
        const mark = projection.fromScreen(...at, editing.draft.at(-1) ?? { angle: 0, radius: 0 });
        if (mark) {
          runStructureCommand(store, { type: 'draftPoint', at: mark, on: curveOf(index) });
        }
        return;
      }
      runStructureCommand(store, { type: 'press', pick: pickable()[index]?.pick ?? null });
    },
    (index) => {
      const hover = curveOf(index);
      const now = store.getState().structure.editing;
      if (hover !== now.hover) dispatch(editingChanged({ ...now, hover }));
    },
  );
  useWidthWheel(drag.scrollWidth, drag.endScroll);

  if (hidden) return null;
  return (
    <svg className={styles.root} width={width} height={height}>
      <StructureDrawing
        drawing={shown}
        ghosts={NO_GHOSTS}
        editing={drawn}
        projection={projection}
        px={1}
        layers={SHOWN}
        onHover={ignore}
        onPick={ignore}
        onGrab={onGrab}
        under={
          pressable && (
            <path
              className={styles.press}
              data-curve-id={pressable.id}
              d={svgPath(sampleCurve(pressable.nodes).map(place))}
              onPointerDown={onPress}
              onPointerMove={(e) => {
                if (e.buttons) ghost.hide();
                else ghost.track(e.clientX, e.clientY, e.target);
              }}
              onPointerLeave={ghost.hide}
            />
          )
        }
      >
        <circle ref={ghost.circle} className={styles.ghost} data-ghost r={5} visibility="hidden" />
      </StructureDrawing>
    </svg>
  );
}

export default StructureSvg;
