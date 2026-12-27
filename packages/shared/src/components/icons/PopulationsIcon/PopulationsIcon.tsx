import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Stars of different sizes, the mix of a population. */
function PopulationsIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="8" cy="9" r="4.5" />
      <circle cx="17" cy="14" r="3" />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="19" r="1.6" />
        <circle cx="17" cy="5.5" r="1.2" />
      </g>
    </Icon>
  );
}

export default PopulationsIcon;
