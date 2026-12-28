import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Several galaxies. */
function GalaxiesIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <ellipse cx="8.5" cy="8" rx="5.5" ry="3" transform="rotate(-25 8.5 8)" />
      <ellipse cx="15.5" cy="16.5" rx="5.5" ry="3" transform="rotate(20 15.5 16.5)" />
      <g fill="currentColor" stroke="none">
        <circle cx="18.5" cy="6" r="1.2" />
      </g>
    </Icon>
  );
}

export default GalaxiesIcon;
