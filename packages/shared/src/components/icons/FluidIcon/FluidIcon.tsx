import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A flow. */
function FluidIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 7c3-3 6 3 9 0s6 3 9 0M3 12c3-3 6 3 9 0s6 3 9 0M3 17c3-3 6 3 9 0s6 3 9 0" />
    </Icon>
  );
}

export default FluidIcon;
