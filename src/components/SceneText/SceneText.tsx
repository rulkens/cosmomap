import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react';
import cx from 'classnames';
import SoftBlur from './SoftBlur/SoftBlur';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useViewCover } from '../../hooks/useViewCover';
import { PHONE_LAYOUT_QUERY } from '../../data/layout/phoneLayoutQuery.constants';
import type { ViewCover } from '../../@types/layout/ViewCover';
import styles from './SceneText.module.css';

export type SceneTextProps = {
  /** The id of the title that names the dialog. */
  readonly labelledBy: string;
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

/**
 * A modal dialog of text over the live scene: a column on the left (at the bottom in the phone
 * layout), the scene blurred beneath it and the rest of the view left clear. Reports how far the
 * column reaches in, so the camera centres the view in what is left.
 */
function SceneText({
  labelledBy,
  describedBy,
  onDismiss,
  onCover,
  covered = false,
  className,
  children,
}: SceneTextProps): ReactNode {
  const rootRef = useRef<HTMLDialogElement>(null);
  const columnRef = useRef<HTMLElement>(null);
  const pressedBeside = useRef(false);
  const [reachPx, setReachPx] = useState<number | null>(null);
  const phoneLayout = useMediaQuery(PHONE_LAYOUT_QUERY);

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
  useViewCover(columnRef, phoneLayout ? 'bottom' : 'left', !covered, report);

  // The browser would give the focus back before React has shown the opener
  // again, so it stays open until `onDismiss` unmounts it.
  const onCancel = (e: SyntheticEvent) => {
    if (!e.cancelable) return;
    e.preventDefault();
    onDismiss();
  };

  // A text selection released beside the column clicks the dialog too, so the press counts.
  const onPointerDown = (e: PointerEvent) => {
    pressedBeside.current = e.target === e.currentTarget;
  };
  const onClick = (e: MouseEvent) => {
    if (e.target === e.currentTarget && pressedBeside.current) onDismiss();
  };

  return (
    <dialog
      ref={rootRef}
      className={cx(styles.root, covered && styles.covered)}
      style={reachPx === null ? undefined : ({ '--reach': `${reachPx}px` } as CSSProperties)}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      tabIndex={-1}
      onCancel={onCancel}
      onPointerDown={onPointerDown}
      onClick={onClick}
    >
      <SoftBlur />
      <section ref={columnRef} className={cx(styles.column, className)}>
        {children}
      </section>
    </dialog>
  );
}

export default SceneText;
