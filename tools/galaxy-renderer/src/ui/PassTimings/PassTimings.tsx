/**
 * PassTimings — the GPU time of each pass the chosen model runs, under the HUD badges, dark
 * without the `?gpuTimings` gate. Each row is a timestamp span, and a tile-based GPU overlaps
 * passes: a span can hold the wait for earlier ones, so the spans add up to more than the
 * frame. They rank variants; the `ms / fps` badge is the frame's own time.
 */
import type { ReactNode } from 'react';
import type { PassTiming } from '../../../@types/engine/PassTiming';
import { PASS_ROWS } from '../../data/passRows';
import { useAppSelector } from '../../state/hooks';
import styles from './PassTimings.module.css';

export type PassTimingsProps = {
  readonly passes: readonly PassTiming[];
  readonly enabled: boolean;
};

const format = (ms: number | null): string => (ms === null ? '—' : `${ms.toFixed(2)} ms`);

function PassTimings({ passes, enabled }: PassTimingsProps): ReactNode {
  const model = useAppSelector((state) => state.document.look.model);
  if (!enabled) return null;
  const rows = PASS_ROWS[model].map(({ label, slots }) => {
    const ran = passes.filter((pass) => slots.includes(pass.slot));
    return { label, ms: ran.length === 0 ? null : ran.reduce((sum, pass) => sum + pass.ms, 0) };
  });
  const total = rows.reduce((sum, row) => sum + (row.ms ?? 0), 0);

  return (
    <div className={styles.root}>
      <div className={styles.header}>GPU passes</div>
      <dl className={styles.list}>
        {rows.map(({ label, ms }) => (
          <div key={label} className={styles.row}>
            <dt>{label}</dt>
            <dd>{format(ms)}</dd>
          </div>
        ))}
        <div className={styles.sum}>
          <dt>Sum, passes overlap</dt>
          <dd>{format(total)}</dd>
        </div>
      </dl>
    </div>
  );
}

export default PassTimings;
