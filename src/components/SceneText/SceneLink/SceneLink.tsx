import type { AnchorHTMLAttributes, ReactNode } from 'react';
import cx from 'classnames';
import styles from './SceneLink.module.css';

export type SceneLinkProps = {
  readonly href: string;
  /** `link` underlined, `quiet` underlined inside a dim line, `bare` styled by `className` alone. */
  readonly look?: 'link' | 'quiet' | 'bare';
} & AnchorHTMLAttributes<HTMLAnchorElement>;

/** A link out of the app, from a scene text: it opens in a new tab. */
function SceneLink({ look = 'link', className, ...rest }: SceneLinkProps): ReactNode {
  return (
    <a
      className={cx(look !== 'bare' && styles[look], className)}
      target="_blank"
      rel="noopener noreferrer"
      {...rest}
    />
  );
}

export default SceneLink;
