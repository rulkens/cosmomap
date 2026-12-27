import type { ReactNode } from 'react';
import styles from './CompareToggle.module.css';

export type CompareToggleProps = {
  readonly pressed: boolean;
  /** Width of the right-hand panel the button stands clear of, CSS px. */
  readonly panelWidthPx: number;
  readonly onToggle: () => void;
  readonly children: ReactNode;
};

/** A bench's top-bar button that shows or hides what its picture is compared against. */
function CompareToggle({
  pressed,
  panelWidthPx,
  onToggle,
  children,
}: CompareToggleProps): ReactNode {
  return (
    <button
      type="button"
      className={styles.root}
      style={{ right: panelWidthPx + 20 }}
      aria-pressed={pressed}
      onClick={onToggle}
    >
      <span aria-hidden>◧</span> {children}
    </button>
  );
}

export default CompareToggle;
