import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Crossing arrows: something else at random. */
function ShuffleIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <path d="M3.5 7h3c5 0 6 10 11 10h3M3.5 17h3c2 0 3.3-1.6 4.4-3.500M13 10.5C14 8.600 15.400 7 17.500 7h3M18 4.500 20.500 7 18 9.500M18 14.500l2.500 2.500-2.500 2.500" />
    </Icon>
  );
}

export default ShuffleIcon;
