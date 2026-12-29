/**
 * SceneText — a modal layer of text over the live scene: a column on the left
 * (at the bottom on a phone), the scene blurred beneath it, and the rest of the
 * view left clear. Reports how far the column reaches in, so the camera centres
 * the view in what is left.
 */

import { useCallback, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import cx from 'classnames';
import SoftBlur from './SoftBlur/SoftBlur';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useModalKeyboard } from '../../hooks/useModalKeyboard';
import { useViewCover } from '../../hooks/useViewCover';
import type { ViewCover } from '../../@types/layout/ViewCover';
import styles from './SceneText.module.css';

export type SceneTextProps = {
  /** Ids or a plain name: a screen with a visible title passes `labelledBy`. */
  readonly labelledBy?: string;
  readonly label?: string;
  readonly describedBy?: string;
  /** Esc, or a click beside the text. */
  readonly onDismiss: () => void;
  /** Must be stable; see `useViewCover`. */
  readonly onCover: (cover: ViewCover | null) => void;
  /** Kept mounted but out of sight and out of reach, so another `SceneText` can stand in front. */
  readonly covered?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
};

function SceneText({
  labelledBy,
  label,
  describedBy,
  onDismiss,
  onCover,
  covered = false,
  className,
  children,
}: SceneTextProps): ReactNode {
  const rootRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<HTMLElement>(null);
  const [reachPx, setReachPx] = useState<number | null>(null);
  const isMobile = useIsMobile();

  useModalKeyboard(rootRef, !covered, onDismiss);

  const report = useCallback(
    (cover: ViewCover | null) => {
      if (cover) setReachPx(cover.reachPx);
      onCover(cover);
    },
    [onCover],
  );
  useViewCover(columnRef, isMobile ? 'bottom' : 'left', !covered, report);

  const onBackdropClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onDismiss();
  };

  return (
    <div
      ref={rootRef}
      className={cx(styles.root, covered && styles.covered)}
      style={reachPx === null ? undefined : ({ '--reach': `${reachPx}px` } as CSSProperties)}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-describedby={describedBy}
      tabIndex={-1}
      inert={covered}
      onClick={onBackdropClick}
    >
      <SoftBlur />
      <section ref={columnRef} className={cx(styles.column, className)}>
        {children}
      </section>
    </div>
  );
}

export default SceneText;
