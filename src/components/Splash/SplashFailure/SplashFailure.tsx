import type { ReactNode } from 'react';
import ActionPill from '../../common/ActionPill/ActionPill';
import { ERROR_COPY } from '../Splash.constants';
import type { SplashError } from '../../../@types/splash/SplashError';
import styles from './SplashFailure.module.css';

export type SplashFailureProps = {
  readonly kind: SplashError['kind'];
  readonly onReload: () => void;
};

/** What went wrong and "Reload", in the text column: with a failed engine no Earth is drawn. */
function SplashFailure({ kind, onReload }: SplashFailureProps): ReactNode {
  return (
    <div className={styles.root}>
      <div className={styles.message} role="alert">
        {ERROR_COPY[kind]}
      </div>
      <ActionPill size="large" label="Reload" onClick={onReload} data-splash-primary />
    </div>
  );
}

export default SplashFailure;
