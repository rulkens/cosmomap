/** The key list behind "?". A native popover, so a click elsewhere closes it. */
import { useEffect, useId, useRef } from 'react';
import CompactInfoTip from '../../../../packages/shared/src/components/common/CompactInfoTip/CompactInfoTip';
import styles from './StructureKeyHelp.module.css';

export type StructureKeyHelpProps = {
  /** Key or gesture, and what it does. */
  readonly rows: readonly (readonly [string, string])[];
};

function StructureKeyHelp({ rows }: StructureKeyHelpProps) {
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    // Capture, so Escape closes the list and keeps the selection behind it.
    const onKey = (e: KeyboardEvent): void => {
      const open = list.current?.matches(':popover-open');
      if (e.key !== '?' && !(e.key === 'Escape' && open)) return;
      list.current?.togglePopover();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  return (
    <>
      <CompactInfoTip label="Keys (?)" placement="left">
        <button type="button" className={styles.button} popoverTarget={id} aria-label="Keys">
          ?
        </button>
      </CompactInfoTip>
      <div ref={list} id={id} popover="auto" className={styles.root}>
        <ul>
          {rows.map(([key, what]) => (
            <li key={`${key} ${what}`}>
              <kbd>{key}</kbd>
              <span>{what}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export default StructureKeyHelp;
