import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Two chain links: a link to copy. */
function LinkIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M10 14a4 4 0 0 0 6 .4l2.6-2.6a4 4 0 0 0-5.7-5.7l-1.4 1.4M14 10a4 4 0 0 0-6-.4l-2.6 2.6a4 4 0 0 0 5.7 5.7l1.4-1.4" />
    </Icon>
  );
}

export default LinkIcon;
