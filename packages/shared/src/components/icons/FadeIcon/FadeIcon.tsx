import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/** Visibility fading with distance. */
function FadeIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
  return (
    <Icon size={size}>
      <circle cx="12" cy="12" r="8.5" />
      <g fill="currentColor" stroke="none">
        <path d="M12 3.5a8.5 8.5 0 0 0 0 17Z" />
      </g>
    </Icon>
  );
}

export default FadeIcon;
