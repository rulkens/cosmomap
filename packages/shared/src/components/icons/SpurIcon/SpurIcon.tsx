import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A short branch leaving an arm. */
function SpurIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 19C5 10 11 5 21 4" />
      <path d="M8.5 10c3 1.5 6 4.5 7 9" />
    </Icon>
  );
}

export default SpurIcon;
