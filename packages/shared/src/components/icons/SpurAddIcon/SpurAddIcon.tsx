import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** One more spur off an arm. */
function SpurAddIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 21C4 12 10 5 19 4" />
      <path d="M7.5 12c3 0 5.5 1.5 6.5 4" />
      <path d="M19 14v7M15.5 17.5h7" />
    </Icon>
  );
}

export default SpurAddIcon;
