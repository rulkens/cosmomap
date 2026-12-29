/**
 * SceneText — a modal dialog of text over the live scene: a column on the left
 * (at the bottom on a phone), the scene blurred beneath it, and the rest of the
 * view left clear. Reports how far the column reaches in, so the camera centres
 * the view in what is left.
 */

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, ReactNode, SyntheticEvent } from 'react';
import cx from 'classnames';
import SoftBlur from './SoftBlur/SoftBlur';
import { useIsMobile } from '../../hooks/useIsMobile';
import { useViewCover } from '../../hooks/useViewCover';
import type { ViewCover } from '../../@types/layout/ViewCover';
import styles from './SceneText.module.css';

export type SceneTextProps = {
  /** Ids or a plain name: a screen with a visible title passes `labelledBy`. */
  readonly labelledBy?: string;
  readonly label?: string;
  readonly describedBy?: string;
  /** Esc, or a click beside the text. Must end in this component unmounting. */
  readonly onDismiss: () => void;
  /** Must be stable; see `useViewCover`. */
  readonly onCover: (cover: ViewCover | null) => void;
  /** Kept mounted but out of sight, while another `SceneText` stands in front of it. */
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
  const rootRef = useRef<HTMLDialogElement>(null);
  const columnRef = useRef<HTMLElement>(null);
  const [reachPx, setReachPx] = useState<number | null>(null);
  const isMobile = useIsMobile();

  // Chrome closes on Esc without a `cancel` when the page has had no click or
  // key yet, so `close` is listened for too. Declared before the effect below:
  // cleanups run in order, so its own `close()` dismisses nothing.
  useLayoutEffect(() => {
    const dialog = rootRef.current!;
    dialog.addEventListener('close', onDismiss);
    return () => dialog.removeEventListener('close', onDismiss);
  }, [onDismiss]);

  // A layout effect: `close()` gives the focus back only while still in the page.
  useLayoutEffect(() => {
    const dialog = rootRef.current!;
    dialog.showModal();
    // Over `showModal`'s own choice, the first link.
    dialog.focus();
    return () => dialog.close();
  }, []);

  const report = useCallback(
    (cover: ViewCover | null) => {
      if (cover) setReachPx(cover.reachPx);
      onCover(cover);
    },
    [onCover],
  );
  useViewCover(columnRef, isMobile ? 'bottom' : 'left', !covered, report);

  // The browser would give the focus back before React has shown the opener
  // again, so it stays open until `onDismiss` unmounts it.
  const onCancel = (e: SyntheticEvent) => {
    if (!e.cancelable) return;
    e.preventDefault();
    onDismiss();
  };

  const onBackdropClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget) onDismiss();
  };

  return (
    <dialog
      ref={rootRef}
      className={cx(styles.root, covered && styles.covered)}
      style={reachPx === null ? undefined : ({ '--reach': `${reachPx}px` } as CSSProperties)}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-describedby={describedBy}
      tabIndex={-1}
      onCancel={onCancel}
      onClick={onBackdropClick}
    >
      <SoftBlur />
      <section ref={columnRef} className={cx(styles.column, className)}>
        {children}
      </section>
    </dialog>
  );
}

export default SceneText;
