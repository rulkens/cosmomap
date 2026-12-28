/** LogoLink — the logo as a link to the website. `className` sizes it by `font-size`. */

import type { ReactNode } from 'react';
import cx from 'classnames';
import Wordmark from '../../../packages/shared/src/components/Wordmark/Wordmark';
import styles from './LogoLink.module.css';

export type LogoLinkProps = {
  readonly className?: string;
};

function LogoLink({ className }: LogoLinkProps): ReactNode {
  return (
    <a
      className={cx(styles.root, className)}
      href="https://cosmomap.org"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="CosmoMap website"
    >
      <Wordmark />
    </a>
  );
}

export default LogoLink;
