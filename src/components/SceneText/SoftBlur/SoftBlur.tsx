import type { ReactNode } from 'react';
import styles from './SoftBlur.module.css';

/**
 * The scene blurred and darkened beneath a `SceneText` column only,
 * sharpening gradually past `--reach`, which the parent sets.
 */
function SoftBlur(): ReactNode {
  return (
    <div className={styles.root} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export default SoftBlur;
