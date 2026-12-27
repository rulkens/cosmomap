/**
 * GpuBootStatus: the overlay a WebGPU tool shows over its canvas until the
 * engine is live: a spinner while booting, a card when it cannot boot.
 */
import type { ReactNode } from 'react';
import cx from 'classnames';
import type { GpuBootState } from '../../@types/components/GpuBootState';
import styles from './GpuBootStatus.module.css';

export type GpuBootStatusProps = {
  readonly status: GpuBootState;
  readonly loadingLabel: string;
  /** What the tool draws and why it needs the GPU, shown on the card. */
  readonly explanation: string;
  /** The thrown message, shown on the card when `status` is `error`. */
  readonly errorDetail: string;
};

function GpuBootStatus({
  status,
  loadingLabel,
  explanation,
  errorDetail,
}: GpuBootStatusProps): ReactNode {
  if (status === 'live') return null;
  if (status === 'loading') {
    return (
      <div className={cx(styles.root, styles.loading)}>
        <div className={styles.spinner} />
        <div className={styles.loadingLabel}>{loadingLabel}</div>
      </div>
    );
  }
  return (
    <div className={cx(styles.root, styles.fallback)}>
      <div className={styles.fallbackCard}>
        <div className={styles.fallbackGlyph}>✦</div>
        <div className={styles.fallbackTitle}>WebGPU is required</div>
        <div className={styles.fallbackBody}>{explanation}</div>
        <ul className={styles.fallbackHints}>
          <li>Use Chrome or Edge 113+ (desktop), or Safari 18+.</li>
          <li>
            Firefox: enable <code>dom.webgpu.enabled</code> in about:config.
          </li>
          <li>On a laptop, make sure hardware acceleration is on.</li>
        </ul>
        <div className={styles.fallbackDetail}>
          {status === 'no-webgpu'
            ? 'WebGPU not available'
            : status === 'no-adapter'
              ? 'No compatible GPU adapter found'
              : errorDetail}
        </div>
      </div>
    </div>
  );
}

export default GpuBootStatus;
