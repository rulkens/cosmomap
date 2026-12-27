import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A bubble blown in the gas. */
function ShellIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5" />
    </Icon>
  );
}

export default ShellIcon;
