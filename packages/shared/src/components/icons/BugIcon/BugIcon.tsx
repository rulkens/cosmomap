import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** The debug views. */
function BugIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <rect x="8" y="8" width="8" height="12" rx="4" />
      <path d="M9.5 8.5a2.5 2.5 0 0 1 5 0M8 13H3.5M16 13h4.5M8.5 10 5 7.5M15.5 10 19 7.5M8.5 17 5 19.5M15.5 17l3.5 2.5" />
    </Icon>
  );
}

export default BugIcon;
