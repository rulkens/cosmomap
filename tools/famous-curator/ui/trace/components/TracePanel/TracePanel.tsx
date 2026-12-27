import { useMemo, type CSSProperties, type ReactNode } from 'react';
import type { GalaxyCurveNode } from '../../../../../../src/@types/galaxy/GalaxyCurveNode';
import type { DiscMark } from '../../../../../../src/@types/galaxy/edit/DiscMark';
import type { PanelFrame } from '../../../../@types/trace/PanelFrame';
import { usePanelPointer } from '../../hooks/usePanelPointer';
import { usePanelView } from '../../hooks/usePanelView';
import { usePanelWheel } from '../../hooks/usePanelWheel';
import type { createTraceDrag } from '../../utils/createTraceDrag';
import TracePicture from '../TracePicture/TracePicture';
import styles from './TracePanel.module.css';

export type TracePanelProps = {
  readonly name: 'sky' | 'polar';
  readonly title: string;
  /** The pane's own button, over its top right corner. */
  readonly button: ReactNode;
  readonly frame: PanelFrame;
  readonly photoUrl: string | null;
  readonly dustUrl: string | null;
  readonly dustOpacity: number;
  readonly wipe: number;
  /** What shows before any zoom: the frame's bounds of interest. */
  readonly home: { x: number; y: number; width: number; height: number };
  /** Changes when the content does, to drop the zoom. */
  readonly resetKey: string;
  readonly children: (px: number) => ReactNode;
  /** Takes the pointer's place and release, a press near the line and a width scroll's end. */
  readonly drag: ReturnType<typeof createTraceDrag>;
  /** A press that did not pan, and the curve under it. */
  readonly onClickAt: (at: DiscMark, on: string | null) => void;
  /** Draws the picture alone. */
  readonly hidden: boolean;
  /** The selected line, when a press on it would add a point. */
  readonly line: readonly GalaxyCurveNode[] | null;
  /** A wheel step over a point of the selected curve. */
  readonly onWidthScroll: (curve: string, node: number, factor: number) => void;
};

function TracePanel(props: TracePanelProps): ReactNode {
  const panel = usePanelView(props.home, props.resetKey);
  usePanelWheel(panel.svg, panel.zoomAt, props.onWidthScroll, props.drag.endScroll);
  const { ghost, handlers } = usePanelPointer(panel, props);
  const { px } = panel;
  // `children` is new when what it draws is, not on a pan: without this every pan step redraws all.
  const { children } = props;
  const overlay = useMemo(() => children(px), [children, px]);

  return (
    <section className={styles.root} data-panel={props.name}>
      <h2 className={styles.title}>{props.title}</h2>
      {props.button}
      <svg
        ref={panel.svg}
        className={styles.canvas}
        viewBox={panel.viewBox}
        style={{ '--px': `${px}px` } as CSSProperties}
        {...handlers}
      >
        <TracePicture
          name={props.name}
          frame={props.frame}
          photoUrl={props.photoUrl}
          dustUrl={props.dustUrl}
          dustOpacity={props.dustOpacity}
          wipe={props.wipe}
        />
        {!props.hidden && overlay}
        <circle ref={ghost} className={styles.ghost} data-ghost r={5 * px} visibility="hidden" />
      </svg>
      {props.hidden && <p className={styles.note}>Structure hidden</p>}
    </section>
  );
}

export default TracePanel;
