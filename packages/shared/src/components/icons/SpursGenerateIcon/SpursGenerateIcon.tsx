import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Spurs filled in along an arm, as such arms have them. */
function SpursGenerateIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3 21C4 12 11 5 21 4" />
      <path d="M5.5 15c2.5.2 4.2 1.4 5 3.5M9 10.5c3 0 5.5 1.5 6.5 4M14 7c2.5 0 4.5 1 6 3" />
    </Icon>
  );
}

export default SpursGenerateIcon;
