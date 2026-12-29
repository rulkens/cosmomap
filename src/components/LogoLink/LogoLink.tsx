/** LogoLink — the logo as a link to the website. `className` sizes it by `font-size`. */

import type { ReactNode } from 'react';
import cx from 'classnames';
import Wordmark from '../../../packages/shared/src/components/Wordmark/Wordmark';
import SceneLink from '../SceneText/SceneLink/SceneLink';
import { SITE_URL } from '../../../packages/shared/src/data/siteUrls.constants';
import styles from './LogoLink.module.css';

export type LogoLinkProps = {
  readonly className?: string;
};

function LogoLink({ className }: LogoLinkProps): ReactNode {
  return (
    <SceneLink
      look="bare"
      className={cx(styles.root, className)}
      href={SITE_URL}
      aria-label="CosmoMap website"
    >
      <Wordmark />
    </SceneLink>
  );
}

export default LogoLink;
