import { useState, type ReactNode } from 'react';
import cx from 'classnames';
import styles from './FoldSection.module.css';

export type FoldSectionProps = {
  /** Header text, rendered uppercase by the stylesheet. */
  readonly title: string;
  /** Open on first mount; folded otherwise. */
  readonly defaultOpen?: boolean;
  readonly children: ReactNode;
  /** The header switch, drawn only with both of these; it does not fold or unfold the section. */
  readonly headerToggle?: boolean;
  readonly onHeaderToggleChange?: (value: boolean) => void;
  /** Refuses the switch but leaves it focusable and the body open to inspection. */
  readonly disabled?: boolean;
  /** Tooltip shown on the header toggle when `disabled`. */
  readonly disabledHint?: string;
};

/**
 * A foldable section, optionally with an on/off switch in its header. Open state is per session
 * and not persisted: a remembered fold made controls "go missing" weeks later.
 */
function FoldSection({
  title,
  defaultOpen = false,
  children,
  headerToggle,
  onHeaderToggleChange,
  disabled,
  disabledHint,
}: FoldSectionProps): ReactNode {
  const [open, setOpen] = useState<boolean>(defaultOpen);

  const hasHeaderToggle = headerToggle !== undefined && onHeaderToggleChange !== undefined;

  return (
    <div>
      <button
        type="button"
        className={styles.header}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden>
          ▸
        </span>
        {/* The switch sits inside the fold button, so each of its events stops here. */}
        {hasHeaderToggle && (
          <input
            type="checkbox"
            className={styles.headerToggle}
            checked={headerToggle}
            aria-disabled={disabled || undefined}
            title={disabled ? disabledHint : undefined}
            onChange={(e) => {
              e.stopPropagation();
              if (disabled) {
                // React fires onChange for a checkbox click's native toggle
                // even when the click was preventDefault()'d, and the native
                // `checked` IDL has already flipped by the time either
                // handler runs — so undo it here rather than upstream. Not
                // the native `disabled` attribute: that drops the control
                // out of the tab order, which defeats announcing the hint.
                e.target.checked = headerToggle ?? false;
                return;
              }
              onHeaderToggleChange(e.target.checked);
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            aria-label={`Toggle ${title}`}
          />
        )}
        <span className={styles.title}>{title}</span>
      </button>
      {/* Always mounted: only a grid row going 0fr to 1fr can animate the height. */}
      <div className={cx(styles.bodyWrapper, open && styles.bodyWrapperOpen)} aria-hidden={!open}>
        <div className={styles.body}>{children}</div>
      </div>
    </div>
  );
}

export default FoldSection;
