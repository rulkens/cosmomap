import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** A smooth field of light: soft contours, one inside another. */
function FluxFieldIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <ellipse cx="12" cy="12" rx="9.5" ry="7" />
      <ellipse cx="12" cy="12" rx="5" ry="3.5" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="12" r="1.2" />
      </g>
    </Icon>
  );
}

export default FluxFieldIcon;
